#!/bin/zsh
cd /Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/correct-readme-publication-status || exit 1
/usr/bin/python3 /Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/correct-readme-publication-status/work-items/correct-readme-publication-status/evidence/sign-readiness.py
result=$?
printf "\nExit: %s. Press Return to close.\n" "$result"
read -r reply
exit "$result"
