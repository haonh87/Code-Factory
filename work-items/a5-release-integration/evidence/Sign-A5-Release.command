#!/bin/zsh
cd "/Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/a5-release-candidate" || exit 1
/usr/bin/python3 "/Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/a5-release-candidate/work-items/a5-release-integration/evidence/sign-release.py"
result=$?
printf "\nExit: %s. Nhấn Return để đóng.\n" "$result"
read -r reply
exit "$result"
