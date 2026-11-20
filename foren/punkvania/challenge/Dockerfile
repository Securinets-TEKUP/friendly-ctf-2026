FROM python:3.11-slim-bookworm
RUN groupadd -r ctf && useradd -r -g ctf ctf
COPY challenge.py launch.sh ynetd /home/ctf/
RUN chown -R root:ctf /home/ctf && chmod 750 /home/ctf/challenge.py /home/ctf/ynetd /home/ctf/launch.sh
USER ctf
EXPOSE 60840
CMD /home/ctf/ynetd -p 60840 /home/ctf/launch.sh
