const BOLD_PATTERN = /(\*\*[^*]+\*\*)/g;

/** The assistant writes plain paragraphs with the odd `**bold**`; nothing else is parsed. */
export const MessageText = ({ text }: { text: string }) => (
  <div className="flex flex-col gap-2 whitespace-pre-line">
    {text
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .map((paragraph, paragraphIndex) => (
        <p key={paragraphIndex}>
          {paragraph.split(BOLD_PATTERN).map((segment, segmentIndex) =>
            segment.startsWith("**") && segment.endsWith("**") ? (
              <strong key={segmentIndex} className="font-medium">
                {segment.slice(2, -2)}
              </strong>
            ) : (
              segment
            ),
          )}
        </p>
      ))}
  </div>
);
