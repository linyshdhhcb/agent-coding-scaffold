import { SaxesParser } from "saxes";
/** Require at least one executed, successful case, reject malformed or failed suites. */
export function testsPassed(xml: string) {
  const parser = new SaxesParser();
  let valid = 0,
    failed = false,
    seen = false,
    active = false,
    skip = false;
  parser.on("doctype", () => {
    throw Error("Unexpected document type in test report");
  });
  parser.on("opentag", (tag) => {
    const name = tag.name,
      attrs = tag.attributes;
    if (["testsuites", "testsuite", "test-run"].includes(name)) {
      seen = true;
      if (
        Number(attrs.failures) > 0 ||
        Number(attrs.errors) > 0 ||
        String(attrs.result) === "Failed"
      )
        failed = true;
    }
    if (name === "testcase") {
      active = true;
      skip = false;
    }
    if (active && name === "skipped") skip = true;
    if (name === "failure" || name === "error") failed = true;
    if (name === "test-case") {
      if (attrs.result === "Passed") valid++;
      if (attrs.result === "Failed") failed = true;
    }
  });
  parser.on("closetag", (tag) => {
    if (tag.name === "testcase" && active) {
      if (!skip) valid++;
      active = false;
    }
  });
  parser.write(xml).close();
  return seen && !failed && valid > 0;
}
