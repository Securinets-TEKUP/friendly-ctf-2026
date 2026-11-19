
def vigenere_decrypt(ciphertext, key):
    result = []
    key_index = 0

    for char in ciphertext:
        if char.isalpha():
            base = ord('A') if char.isupper() else ord('a')
            shift = ord(key[key_index % len(key)].upper()) - ord('A')

            decrypted = chr(
                (ord(char) - base - shift) % 26 + base
            )

            result.append(decrypted)
            key_index += 1
        else:
            result.append(char)

    return ''.join(result)


ciphertext = "Fybonznfsb{jfz33_b3ry_gi3_u3yn3w}"

# Reverse encryption order
keys = ["JUPITER", "MARS", "SATURN"]

plaintext = ciphertext

for key in keys:
    plaintext = vigenere_decrypt(plaintext, key)

print("Recovered flag:", plaintext)
