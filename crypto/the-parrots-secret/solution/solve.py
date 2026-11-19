#!/usr/bin/env python3

ciphertext = "}shzygz_hpz3kh_g0iizk{hgvmrifxvH"


def atbash(text):
    result = ""

    for char in text:
        if "a" <= char <= "z":
            result += chr(ord("z") - ord(char) + ord("a"))
        elif "A" <= char <= "Z":
            result += chr(ord("Z") - ord(char) + ord("A"))
        else:
            result += char

    return result


# Undo the final reversal, then apply Atbash.
flag = atbash(ciphertext[::-1])
print("[+] Recovered flag:", flag)
