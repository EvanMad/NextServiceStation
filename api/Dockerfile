# Use an official Golang image as a base image
FROM golang:1.23 AS builder

# Set the Current Working Directory inside the container
WORKDIR /app

# Copy the go.mod and go.sum files to the container
COPY api/go.mod api/go.sum ./

# Download Go dependencies. Dependencies are cached if the go.mod and go.sum files are not changed
RUN go mod tidy

# Copy the rest of the application code to the container
COPY api/ .

# Copy the .env file from project root
COPY .env .

# Build the Go app
RUN CGO_ENABLED=0 GOOS=linux go build -o /nss ./cmd/main.go

# Start a new stage from a small, minimal image to reduce the final image size
FROM alpine:latest

# Set the Current Working Directory inside the container
WORKDIR /root/

# Copy the pre-built binary from the builder stage
COPY --from=builder /nss .
COPY --from=builder /app/.env .

# Expose port (replace with your app's actual port if needed)
EXPOSE 8080

# Command to run the executable
CMD ["./nss"]

