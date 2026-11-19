#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

int main(void)
{
    char flag[100];
    setvbuf(stdout, NULL, _IONBF, 0);

    char *env = getenv("RCTF_FLAG");
    if (env && *env) {
        snprintf(flag, sizeof flag, "%s", env);
    } else {
        FILE *f = fopen("flag.txt", "r");
        if (!f) {
            puts("error: flag.txt not found");
            return 1;
        }
        if (!fgets(flag, sizeof flag, f))
            flag[0] = '\0';
        fclose(f);
    }
    flag[strcspn(flag, "\n")] = '\0';

    srand(time(NULL));
    unsigned char c = 'A' + rand() % 26;

    puts("=== serial-keyller ===");
    printf("Your serial: ");
    for (int i = 0; flag[i]; i++) {
        c ^= flag[i];
        printf("%02x", c);
    }
    putchar('\n');

    return 0;
}