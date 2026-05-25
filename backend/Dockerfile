FROM golang:1.26-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN go build -o stockit ./cmd/api

FROM alpine:3.20
WORKDIR /app
COPY --from=builder /app/stockit .
COPY --from=builder /app/migrations ./migrations
EXPOSE 8080
CMD ["./stockit"]
