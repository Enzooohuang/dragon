export function parseTextIntoBlocks(text, imageMap = {}, filename = '') {
  // Remove escaped newlines and replace with actual newlines
  const cleanText = text
    .replace(/\\n/g, '\n')
    // Remove the surrounding quotes if they exist
    .replace(/^'|'$/g, '');

  // Split into lines first
  const lines = cleanText.split('\n');
  const blocks = [];
  let currentBlock = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd(); // Remove trailing spaces but keep leading spaces
    
    // Check if line is a bullet point
    const bulletMatch = line.match(/^(\s*)[*-]\s(.*)$/);
    if (bulletMatch) {
      // If there was a previous block, add it
      if (currentBlock.trim()) {
        blocks.push({
          id: filename + String(blocks.length + 1),
          text: currentBlock.trim(),
          filename: filename,
        });
        currentBlock = '';
      }

      // Add bullet point as a new block
      const indentLevel = bulletMatch[1].length; // Count spaces before * or -
      const bulletText = bulletMatch[2];
      blocks.push({
        id: filename + String(blocks.length + 1),
        text: '*'.repeat(Math.floor(indentLevel/2) + 1) + ' ' + bulletText, // Convert spaces to bullet level
        type: 'bullet',
        filename: filename,
      });
    } else if (line.trim() === '') {
      // Empty line - add current block if exists
      if (currentBlock.trim()) {
        blocks.push({
          id: filename + String(blocks.length + 1),
          text: currentBlock.trim(),
          filename: filename,
        });
        currentBlock = '';
      }
    } else {
      // Regular text - append to current block
      currentBlock += (currentBlock ? '\n' : '') + line;
    }
  }

  // Add any remaining block
  if (currentBlock.trim()) {
    blocks.push({
      id: filename + String(blocks.length + 1),
      text: currentBlock.trim(),
      filename: filename,
    });
  }

  // Handle images in blocks
  if (imageMap) {
    blocks.forEach((block) => {
      const match = block.text.match(/!\[.*?\]\((.*?)\)/);
      if (match) {
        block.image = imageMap[match[1]];
      }
    });
  }

  return blocks;
}
