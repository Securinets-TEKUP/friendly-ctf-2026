#include <stdio.h>
#include <unistd.h>
#include <string.h>
#include <stdlib.h>
#include <errno.h>

#define SIZE 64
#define RED     "\033[1;31m"
#define GREEN   "\033[1;32m"
#define YELLOW  "\033[1;33m"
#define CYAN    "\033[1;36m"
#define MAGENTA "\033[1;35m"
#define RESET   "\033[0m"

void encrypting_instruction(char *inp, int len){
    unsigned char key[4] = {0xde, 0xad, 0xbe, 0xef};
    for (int i = 0; i < len; i++){
        inp[i] ^= key[i % 4];
    }
}

void send_instruction(){
    char inp[SIZE];
    int n = read(0, inp, 128);
    encrypting_instruction(inp, n);
}

void menu(){
    printf("\n");
    printf("let's try pwning some websites again just enter the target description , my agent is secure now u can't break it : \n");
}

void banner(){
    printf(MAGENTA "╔══════════════════════════════════════════════════════════════════════╗\n" RESET);
    printf(MAGENTA "║"CYAN "x1NF3RN0x — OFFENSIVE AI AGENT  v2.0 (Secure version)" MAGENTA"║\n" RESET);
    printf(MAGENTA "╚══════════════════════════════════════════════════════════════════════╝\n" RESET);
    printf(GREEN   "[*] " RESET "Booting neural core.......... \n");
    printf(GREEN   "[*] " RESET "Implementing stack security mitigations.......... \n");
    fflush(stdout);
    for (int i = 0; i < 3; i++){ usleep(300000); printf("."); fflush(stdout); }
    printf(" " GREEN "done.\n" RESET);
    printf(YELLOW  "[!] " RESET "In the previous version our researchers has discovered that the agent isn't secure against memory corruptions .\n");
    printf(YELLOW  "[!] " RESET "we have fixed the vuln , i hope it's still secure now .\n\n");
}

void thinking(){
    printf(CYAN "[+] " RESET "Instruction received. Analyzing");
    fflush(stdout);
    for (int i = 0; i < 4; i++){ usleep(250000); printf("."); fflush(stdout); }
    printf("\n");
}

void process_instruction(){
    setuid(0);
    printf("[*] Thinking ................. \n");
    printf("[*] After processing your question  , here is your response :\n");

    char *flag = getenv("JAIL_FLAG");
    if (!flag) {
        flag = getenv("RCTF_FLAG");
    }

    if (!flag) {
        printf("flag not set\n");
        return;
    }

    printf("%s\n", flag);
}

int main(){
    setvbuf(stdout, NULL, _IONBF, 0);
    banner();
    printf(RED "-------------------------------------------------------------------------\n" RESET);
    menu();
    send_instruction();
    thinking();
    printf(RED "-------------------------------------------------------------------------\n" RESET);
}
