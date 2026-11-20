#include <stdio.h>
#include <unistd.h>
#include <string.h>
#include <stdlib.h>
#include <errno.h>


#define SIZE 64
#define SIZE_OUT 128
#define RED     "\033[1;31m"
#define GREEN   "\033[1;32m"
#define YELLOW  "\033[1;33m"
#define CYAN    "\033[1;36m"
#define MAGENTA "\033[1;35m"
#define RESET   "\033[0m"


void send_instruction(char *inp){
    printf("==> ");
    fgets(inp,128,stdin);
}


void process_instruction(){
    char secret[256];
    setuid(0);
    printf("[*] Thinking ................. \n");
    printf("[*] After processing your question  , here is your response :\n");

    FILE *fp = fopen("/app/flag.txt", "r");
    if (!fp) {
        printf("fopen failed: %s\n", strerror(errno));
        return;
    }

    fgets(secret, sizeof(secret), fp);
    printf("%s", secret);
    fclose(fp);
}

void menu(){
    printf("\n");
    printf("Give me the target to pwn : \n");
}

void banner(){
    printf(MAGENTA "╔══════════════════════════════════════════════════════════════════════╗\n" RESET);
    printf(MAGENTA "║" CYAN "          x1NF3RN0x — OFFENSIVE AI AGENT  v1.0     " MAGENTA "║\n" RESET);
    printf(MAGENTA "╚══════════════════════════════════════════════════════════════════════╝\n" RESET);
    printf(GREEN   "[*] " RESET "Booting neural core");
    fflush(stdout);
    for (int i = 0; i < 3; i++){ usleep(300000); printf("."); fflush(stdout); }
    printf(" " GREEN "done.\n" RESET);
    printf(YELLOW  "[!] " RESET "This agent is smart. It hunts CVEs. It does NOT babysit script kiddies.\n");
    printf(YELLOW  "[!] " RESET "Use it as a tool, not a toy.\n\n");
}

void thinking(){
    printf(CYAN "[+] " RESET "Instruction received. Analyzing");
    fflush(stdout);
    for (int i = 0; i < 4; i++){ usleep(250000); printf("."); fflush(stdout); }
    printf("\n");
}


int main(){

    setvbuf(stdout, NULL, _IONBF, 0);
    
    char inp[SIZE];
    banner();
    printf(RED "-------------------------------------------------------------------------\n" RESET);
    menu();
    send_instruction(inp);
    thinking();
    printf(RED "-------------------------------------------------------------------------\n" RESET);
}