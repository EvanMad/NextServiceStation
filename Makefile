SHELL := /bin/bash

.PHONY: fmt lint clean build test release help

# Formatting
fmt:
	@gofumpt -l -w .

# Linting
lint:
	@golangci-lint run

# Cleanup
clean:
	@echo "Cleaning up..."
	@rm -rf bin/
	@echo "Cleanup complete."

# Build
build:
	@go build -o bin/nss .

run:
	@go run .

# Testing
test:
	@go test ./... -cover

# Versioning
VERSION := $(shell git describe --tags --always)

# Release
release: clean build
	@echo "Releasing version $(VERSION)..."
	# ... your release commands here ...
	@echo "Release complete."

# Help
help:
	@echo "Available make targets:"
	@grep -E '^[a-zA-Z0-9_]+:' Makefile | sed 's/://' | awk '{print "  ", $$0}'

# Python tests
api-test:
	@echo "Running API tests..."
	@(cd python/testpy && uv run pytest -v)

# Default target
.DEFAULT_GOAL := help
