#!/bin/zsh
cd -- '/Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/release-v2.11.1' || exit 1
/usr/bin/env python3 '/Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/release-v2.11.1/work-items/release-workflow-bundle-v2-11-1/evidence/sign-readiness.py'
result=$?
printf "\nMã kết quả: %s. Nhấn Enter để đóng.\n" "$result"
read -r reply
exit "$result"
