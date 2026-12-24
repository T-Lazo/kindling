import Link from "next/link";
import { Notice } from "@/components/notice";
import { buttonStyle } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Notice title="That one went up in smoke">
      <p>There is no page here.</p>
      <Link href="/" className={`${buttonStyle({ look: "ember" })} mt-6`}>
        Back to the fire
      </Link>
    </Notice>
  );
}
