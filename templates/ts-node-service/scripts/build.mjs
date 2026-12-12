import ts from "typescript";
const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
const input = ts.parseJsonConfigFileContent(config.config, ts.sys, ".", {
  outDir: process.argv[2] || "dist",
});
const program = ts.createProgram(input.fileNames, input.options);
const errors = [...input.errors, ...ts.getPreEmitDiagnostics(program)];
if (errors.length) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext(errors, {
      getCurrentDirectory: process.cwd,
      getCanonicalFileName: (x) => x,
      getNewLine: () => "\n",
    }),
  );
  process.exitCode = 1;
} else if (program.emit().emitSkipped) {
  process.exitCode = 1;
}
