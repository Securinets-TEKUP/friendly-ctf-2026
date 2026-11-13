#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

static void win(void) {
    const char *flag = getenv("RCTF_FLAG");
    puts("Access granted.");
    puts(flag != NULL ? flag : "flag-not-injected");
    fflush(stdout);
    _exit(0);
}

static void note(void) {
    char message[32];

    puts("Beginner Notes");
    puts("Leave a note:");
    fflush(stdout);
    read(STDIN_FILENO, message, 128);
    puts("Thanks for the note.");
}

int main(void) {
    setvbuf(stdout, NULL, _IONBF, 0);
    note();
    return 0;
}