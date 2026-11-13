FROM alpine:3.20 AS build

RUN apk add --no-cache build-base
WORKDIR /build
COPY vuln.c .
RUN gcc -O0 -fno-stack-protector -no-pie -o bof vuln.c

FROM alpine:3.20

RUN apk add --no-cache socat \
	&& addgroup -S ctf \
	&& adduser -S -G ctf ctf
COPY --from=build /build/bof /usr/local/bin/bof
RUN chown root:ctf /usr/local/bin/bof && chmod 750 /usr/local/bin/bof
USER ctf
EXPOSE 8080
CMD ["socat", "TCP-LISTEN:8080,reuseaddr,fork", "EXEC:/usr/local/bin/bof,stderr"]
