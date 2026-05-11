const fs = require("fs");
const path = require("path");

function remove(targetPath) {
  fs.rmSync(targetPath, {
    recursive: true,
    force: true,
  });
}

function writeFile(targetPath, content) {
  fs.mkdirSync(path.dirname(targetPath), {
    recursive: true,
  });

  fs.writeFileSync(targetPath, content);
}

remove("src/app/sign-up/page.tsx");
remove("src/app/sign-up/[[...sign-up]]");

writeFile(
  "src/app/sign-up/[[...sign-up]]/page.tsx",
  `import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <SignUp />
    </main>
  );
}
`
);

console.log("Sign-up catch-all route fixed.");
