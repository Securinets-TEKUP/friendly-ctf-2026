package main

import (
	"bufio"
	"crypto/subtle"
	"fmt"
	"io"
	"log"
	"net"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"
	"unicode"

	"github.com/charmbracelet/lipgloss"
	"github.com/muesli/termenv"
)

// ───────────────────────── Challenge data ─────────────────────────

// Maximum wrong attempts per question (resets on every new question).
const maxAttempts = 3

// Expected answers are lowercase because player input is lowercased.
var questions = []struct{ Text, Answer string }{
	{"What is the FTP username used in the successful login?", "analyst"},
	{"What is the password for that user?", "s3cur3p@ss!"},
	{"What is the name of the Excel file downloaded?", "financials.xlsx"},
	{"How many failed login attempts occurred?", "940"},
	{"What FTP server software and version is running? (Format: software version)", "vsftpd 3.0.5"},
	{"What is the flag found in cell B2 of the Excel file?", "securinets{ftp_excel_leak_2026}"},
	{"What is the size in bytes of the downloaded Excel file?", "4899"},
}

// ───────────────────────── Settings ─────────────────────────

const (
	contentWidth = 64                // we can't know the player's terminal width over nc
	idleTimeout  = 2 * time.Minute   // max wait for an answer
	maxSession   = 20 * time.Minute  // hard cap per connection
	redrawScreen = true              // clear the screen on every redraw (set false to keep scrollback)
	clearCode    = "\033[2J\033[H"
)

// ───────────────────────── Styling ─────────────────────────

const (
	cPurple = "#7D56F4"
	cPink   = "#FF5F87"
	cGreen  = "#04B575"
	cRed    = "#FF4D4D"
	cYellow = "#FFCC66"
	cMuted  = "#626262"
	cText   = "#DDDDDD"
)

var (
	gradFrom = [3]int{0x7D, 0x56, 0xF4}
	gradTo   = [3]int{0xFF, 0x5F, 0x87}
)

type styles struct {
	r                                        *lipgloss.Renderer
	banner, label, question, hintLabel       lipgloss.Style
	hintDot, hintSym, ok, bad, muted, text   lipgloss.Style
	heart, heartLost, prompt, spin, loseBox  lipgloss.Style
	flag                                     lipgloss.Style
}

// newStyles forces TrueColor: the server's stdout isn't a TTY (we're in
// Docker, writing to a socket), so lipgloss would otherwise strip all colors.
func newStyles() styles {
	r := lipgloss.NewRenderer(io.Discard)
	r.SetColorProfile(termenv.TrueColor)
	r.SetHasDarkBackground(true)
	ns := r.NewStyle
	col := func(c string) lipgloss.Color { return lipgloss.Color(c) }
	return styles{
		r:         r,
		banner:    ns().Border(lipgloss.RoundedBorder()).BorderForeground(col(cPurple)).Padding(0, 2).Align(lipgloss.Center).Width(contentWidth - 2),
		label:     ns().Foreground(col(cPink)).Bold(true),
		question:  ns().Foreground(col(cText)).Bold(true).Width(contentWidth),
		hintLabel: ns().Foreground(col(cMuted)),
		hintDot:   ns().Foreground(col(cMuted)),
		hintSym:   ns().Foreground(col(cYellow)).Bold(true),
		ok:        ns().Foreground(col(cGreen)).Bold(true),
		bad:       ns().Foreground(col(cRed)).Bold(true),
		muted:     ns().Foreground(col(cMuted)),
		text:      ns().Foreground(col(cText)).Width(contentWidth),
		heart:     ns().Foreground(col(cRed)),
		heartLost: ns().Foreground(col(cMuted)),
		prompt:    ns().Foreground(col(cPink)).Bold(true),
		spin:      ns().Foreground(col(cYellow)),
		loseBox:   ns().Border(lipgloss.RoundedBorder()).BorderForeground(col(cRed)).Padding(0, 2).Align(lipgloss.Center).Width(contentWidth - 2),
		flag:      ns().Foreground(col(cYellow)).Bold(true),
	}
}

func lerp(a, b int, t float64) int { return a + int(float64(b-a)*t) }

// gradient colors each rune along the purple → pink ramp.
func (st styles) gradient(text string, bold bool) string {
	runes := []rune(text)
	var b strings.Builder
	for i, c := range runes {
		t := 0.0
		if len(runes) > 1 {
			t = float64(i) / float64(len(runes)-1)
		}
		hex := fmt.Sprintf("#%02x%02x%02x",
			lerp(gradFrom[0], gradTo[0], t),
			lerp(gradFrom[1], gradTo[1], t),
			lerp(gradFrom[2], gradTo[2], t))
		b.WriteString(st.r.NewStyle().Foreground(lipgloss.Color(hex)).Bold(bold).Render(string(c)))
	}
	return b.String()
}

// ───────────────────────── Views (pure string builders) ─────────────────────────

func (st styles) bannerView() string {
	title := st.gradient(" FORENSICS", true) + st.muted.Render("  ·  The Leak")
	return st.banner.Render(title)
}

func (st styles) progressView(solved int) string {
	const barWidth = 28
	filled := solved * barWidth / len(questions)
	bar := st.gradient(strings.Repeat("█", filled), false) +
		st.muted.Render(strings.Repeat("░", barWidth-filled))
	return bar + st.muted.Render(fmt.Sprintf("  %d/%d solved", solved, len(questions)))
}

func (st styles) heartsView(lives int) string {
	parts := make([]string, maxAttempts)
	for i := range parts {
		if i < lives {
			parts[i] = st.heart.Render("♥")
		} else {
			parts[i] = st.heartLost.Render("♡")
		}
	}
	return strings.Join(parts, " ")
}

// hintView mirrors the old bash "Format:" hint: letters/digits are hidden,
// spaces and symbols are shown.
func (st styles) hintView(answer string) string {
	var b strings.Builder
	for _, c := range answer {
		switch {
		case unicode.IsLetter(c) || unicode.IsDigit(c):
			b.WriteString(st.hintDot.Render("•"))
		case c == ' ':
			b.WriteString(" ")
		default:
			b.WriteString(st.hintSym.Render(string(c)))
		}
	}
	return st.hintLabel.Render("Format  ") + b.String()
}

func (st styles) screen(idx, lives int, notice string) string {
	q := questions[idx]
	left := st.label.Render(fmt.Sprintf("Question %d/%d", idx+1, len(questions)))
	right := st.heartsView(lives)
	gap := max(contentWidth-lipgloss.Width(left)-lipgloss.Width(right), 1)

	parts := []string{st.bannerView(), ""}
	if idx == 0 && lives == maxAttempts {
		parts = append(parts, st.text.Render(fmt.Sprintf(
			"Answer all %d questions correctly to receive the flag.\nYou get %d attempts per question. Good luck !! :3",
			len(questions), maxAttempts)), "")
	}
	parts = append(parts,
		st.progressView(idx), "",
		left+strings.Repeat(" ", gap)+right,
		st.question.Render(q.Text), "",
		st.hintView(q.Answer),
	)
	if notice != "" {
		parts = append(parts, notice)
	}
	return redraw(lipgloss.JoinVertical(lipgloss.Left, parts...) + "\n\n")
}

func (st styles) winScreen(flag string) string {
	confetti := st.gradient("✦ ✧ ★ ✧ ✦ ✧ ★ ✧ ✦ ✧ ★ ✧ ✦ ✧ ★ ✧ ✦", false)
	return redraw(lipgloss.JoinVertical(lipgloss.Left,
		st.bannerView(), "",
		st.progressView(len(questions)), "",
		st.ok.Render("✔ All questions solved — challenge complete!"),
		confetti, "",
		st.muted.Render("Here is your flag:"),
		st.flag.Render(flag), // own plain line, easy to copy
	) + "\n\n")
}

func (st styles) loseScreen() string {
	msg := st.bad.Render("ACCESS DENIED") + "\n" +
		st.muted.Render("Too many wrong attempts. Connection closing…")
	return redraw(lipgloss.JoinVertical(lipgloss.Left,
		st.bannerView(), "",
		st.loseBox.Render(msg),
	) + "\n\n")
}

func redraw(s string) string {
	if redrawScreen {
		return clearCode + s
	}
	return s
}

// ───────────────────────── Session (one per connection) ─────────────────────────

type session struct {
	conn  net.Conn
	in    *bufio.Scanner
	st    styles
	flag  string
	until time.Time // hard session deadline
}

func (s *session) send(text string) bool {
	_, err := io.WriteString(s.conn, text)
	return err == nil
}

func (s *session) readLine() (string, bool) {
	deadline := time.Now().Add(idleTimeout)
	if deadline.After(s.until) {
		deadline = s.until
	}
	s.conn.SetReadDeadline(deadline)
	if !s.in.Scan() {
		return "", false // disconnect, timeout, or absurdly long line
	}
	return s.in.Text(), true
}

// spin plays a short "verifying…" animation on the current line.
func (s *session) spin() {
	frames := []string{"⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"}
	for i := 0; i < 6; i++ {
		s.send("\r\033[2K" + s.st.spin.Render(frames[i%len(frames)]) + s.st.muted.Render(" verifying…"))
		time.Sleep(80 * time.Millisecond)
	}
	s.send("\r\033[2K")
}

// ask prompts until the player types something, then returns (correct, stillConnected).
// Blank lines are ignored so a stray Enter doesn't cost an attempt.
func (s *session) ask(expected string) (bool, bool) {
	for {
		if !s.send(s.st.prompt.Render("❯ ")) {
			return false, false
		}
		line, ok := s.readLine()
		if !ok {
			return false, false
		}
		answer := strings.ToLower(strings.TrimSpace(line))
		if answer == "" {
			continue
		}
		s.spin()
		return subtle.ConstantTimeCompare([]byte(answer), []byte(expected)) == 1, true
	}
}

func (s *session) run() {
	notice := ""
	for idx, q := range questions {
		lives := maxAttempts
		for {
			if !s.send(s.st.screen(idx, lives, notice)) {
				return
			}
			correct, ok := s.ask(q.Answer)
			if !ok {
				return
			}
			if correct {
				notice = s.st.ok.Render("✔ Correct!")
				break
			}
			lives--
			if lives == 0 {
				s.send(s.st.loseScreen())
				return
			}
			word := "attempts"
			if lives == 1 {
				word = "attempt"
			}
			notice = s.st.bad.Render(fmt.Sprintf("✘ Wrong answer — %d %s left", lives, word))
		}
	}
	s.send(s.st.winScreen(s.flag))
}

func handle(conn net.Conn, st styles, flag string) {
	defer conn.Close()
	in := bufio.NewScanner(conn)
	in.Buffer(make([]byte, 0, 1024), 1024) // answers are short; reject huge lines
	s := &session{conn: conn, in: in, st: st, flag: flag, until: time.Now().Add(maxSession)}
	s.run()
}

// ───────────────────────── main ─────────────────────────

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func main() {
	addr := net.JoinHostPort(env("HOST", "0.0.0.0"), env("PORT", "58142"))
	flag := env("RCTF_FLAG", "flag-not-injected")
	st := newStyles()

	ln, err := net.Listen("tcp", addr)
	if err != nil {
		log.Fatalf("listen: %v", err)
	}
	log.Printf("listening on %s", addr)

	// As PID 1 in a container, SIGTERM is ignored unless we handle it.
	sig := make(chan os.Signal, 1)
	signal.Notify(sig, os.Interrupt, syscall.SIGTERM)
	go func() { <-sig; ln.Close(); os.Exit(0) }()

	for {
		conn, err := ln.Accept()
		if err != nil {
			log.Printf("accept: %v", err)
			continue
		}
		go handle(conn, st, flag)
	}
}
