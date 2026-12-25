#!/bin/bash

# Simple script to deploy and update NSS.
# Temporary system - builds containers on remote server rather than locally or using a CI/CD system properly/

# Source the .env file to load environment variables
if [ -f .env ]; then
    source .env
else
    echo "Error: .env file not found!"
    exit 1
fi

# Check if required variables are set
if [ -z "$REMOTE_HOST" ] || [ -z "$REMOTE_USER" ] || [ -z "$REMOTE_PATH" ]; then
    echo "Error: REMOTE_HOST, REMOTE_USER, or REMOTE_PATH not set in .env file."
    exit 1
fi

# Determine the target branch
if [ -z "$1" ]; then
    # No branch name provided as an argument, get the current local branch
    echo "No branch name provided. Using current local branch..."
    TARGET_BRANCH=$(git rev-parse --abbrev-ref HEAD)
    if [ -z "$TARGET_BRANCH" ]; then
        echo "Error: Could not determine current local git branch."
        echo "Please run this script inside a git repository or provide a branch name."
        exit 1
    fi
    echo "Using local branch: $TARGET_BRANCH"
else
    # Use the branch name provided as an argument
    TARGET_BRANCH="$1"
    echo "Using provided branch: $TARGET_BRANCH"
fi


echo "Connecting to $REMOTE_USER@$REMOTE_HOST..."

# SSH into the server and execute commands
# The '&&' ensures that each command succeeds before the next one is executed.
# We pass the TARGET_BRANCH variable to the remote shell using HEREDOC syntax
ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
    # Source the bash profile to ensure environment variables (like PATH) are loaded
    # This is often needed for non-interactive SSH sessions to find commands like 'uv'.
    if [ -f ~/.zshrc ]; then
        source ~/.zshrc
    elif [ -f ~/.profile ]; then
        source ~/.profile
    fi

    echo 'Changing directory to $REMOTE_PATH...'
    cd "$REMOTE_PATH" || { echo 'Error: Could not change directory.'; exit 1; }

    echo 'Fetching all git branches...'
    git fetch --all || { echo 'Error: Git fetch failed.'; exit 1; }

    echo 'Switching to branch: $TARGET_BRANCH...'
    git checkout "$TARGET_BRANCH" || { echo 'Error: Git checkout to branch \"$TARGET_BRANCH\" failed.'; exit 1; }
    git pull origin "$TARGET_BRANCH" || { echo 'Error: Git pull failed.'; exit 1; }

    echo 'Listing directory contents:'
    ls -la || { echo 'Error: ls failed.'; exit 1; }

    # Ensure docker commands are available (often in PATH after sourcing profile)
    docker compose down || { echo 'Error: Docker compose down failed.'; exit 1; }
    # --wait blocks until postgis passes its healthcheck, so the pipelines can connect
    docker compose up --build -d --wait || { echo 'Error: Docker compose up failed.'; exit 1; }

    echo 'Running pipeline...'
    # Now 'uv' should be found because the environment is loaded
    ./scripts/run-pipelines.sh || { echo 'Error: run-pipelines.sh failed.'; exit 1; }

    echo 'Commands executed successfully.'
EOF

echo "Disconnected from $REMOTE_HOST."

exit 0
