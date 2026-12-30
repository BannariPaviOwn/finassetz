export function SetupNotice({
  title,
  message,
  missing,
  heading = "h1",
}: {
  title: string;
  message: string;
  missing?: string[];
  heading?: "h1" | "h2";
}) {
  const Heading = heading;
  return (
    <div className="setup-notice">
      <p className="eyebrow">Setup needed</p>
      <Heading>{title}</Heading>
      <p>{message}</p>
      {missing && missing.length > 0 ? (
        <p className="fine">Missing: {missing.join(", ")}.</p>
      ) : null}
    </div>
  );
}
