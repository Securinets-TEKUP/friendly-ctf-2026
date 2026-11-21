# Classified No More

1. Extract the hash: pdf2john.pl handout/locked.pdf > hash.txt
2. Crack it: john --wordlist=rockyou.txt hash.txt → trustno1
3. Decrypt: qpdf --password=trustno1 --decrypt handout/locked.pdf out.pdf
4. The flag is on the last (addendum) page: Securinets{weak_link_found}

Source document: excerpt of the Report of the President's Commission on the
Assassination of President John F. Kennedy (Warren Commission Report), 1964,
U.S. Government Printing Office, public domain.
