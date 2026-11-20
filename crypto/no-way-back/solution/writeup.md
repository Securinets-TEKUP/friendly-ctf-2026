# No Way Back

1. The string has 32 hex characters, so it is an MD5 hash.
2. Crack it with a wordlist attack:
   hashcat -m 0 hash.txt /usr/share/wordlists/rockyou.txt
   (or look it up on CrackStation)
3. The recovered secret is `trustno1`.
4. Flag: Securinets{trustno1}

Lesson: MD5 is a one-way hash, not encryption, but weak passwords fall quickly to dictionary attacks.
