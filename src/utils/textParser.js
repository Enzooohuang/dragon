export function parseTextIntoBlocks(text) {
  // Remove escaped newlines and replace with actual newlines
  const cleanText = text
    .replace(/\\n/g, '\n')
    // Remove the surrounding quotes if they exist
    .replace(/^'|'$/g, '');

  // Split into paragraphs (blocks) by double newlines
  const blocks = cleanText
    .split('\n\n')
    .filter((block) => block.trim() !== '')
    .map((block, index) => ({
      id: String(index + 1),
      text: block.trim(),
    }));

  return blocks;
}
