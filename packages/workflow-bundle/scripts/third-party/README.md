# Offline JavaScript and TypeScript parser

`babel-parser.cjs` is the unmodified `lib/index.js` from [@babel/parser 7.29.8](https://registry.npmjs.org/@babel/parser/-/parser-7.29.8.tgz). Its license is in `babel-parser.LICENSE`. The CLI loads this copy only when inspecting JS, TS, JSON or JSONC. It never loads plugins or dependencies from the inspected project.

- Archive SHA-256 `20f1459b23066ba65d0dec68ee59ff5e2284c72fe22f98a7153a6cccef903c80`
- Parser SHA-256 `6969920ae0610df927b6b3e675d1309372c268e36d391652af8e3e0183cbe8f8`

For upgrades, verify the distribution, replace the file and license together and repeat the syntax, staged Git and archive tests.
