FROM golang:1.25-alpine AS build
WORKDIR /src
COPY go.mod go.sum* ./
COPY main.go .
# go.sum is created here if it isn't committed yet
RUN go mod tidy && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /quiz .

FROM alpine:3.21
RUN addgroup -S ctf && adduser -S -G ctf ctf
WORKDIR /srv
COPY --from=build /quiz /srv/quiz
USER ctf
EXPOSE 58142
CMD ["/srv/quiz"]
