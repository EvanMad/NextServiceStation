SHELL := /bin/bash

.PHONY: fmt lint clean build test release help api-test python-api-generate

# Formatting
fmt:
	@cd api && gofumpt -l -w .

# Linting
lint:
	@cd api && golangci-lint run

# Cleanup
clean:
	@echo "Cleaning up..."
	@rm -rf bin/
	@echo "Cleanup complete."

# Build
build:
	@cd api && go build -o ../bin/nss cmd/main.go

run:
	@cd api && go run cmd/main.go

# Testing
test:
	@cd api && go test ./... -cover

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

python-api-generate:
	@echo "Generating Python API client..."
	@openapi-generator generate -i api/openapi.yaml -g python -o ./python/python-client

# Default target
.DEFAULT_GOAL := help
