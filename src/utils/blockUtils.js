let blockCounter = 0;

export const getBlockType = (block) => {
  if (block.type) return block.type;

  const text = block.text.trim();
  if (text.match(/!\[.*\]\(.*\)/)) {
    block.type = 'image';
    const match = text.match(/!\[(.*)\]\((.*)\)/);
    block.imagePath = match[2];
    return 'image';
  }
  if (text.startsWith('# ')) {
    block.text = text.substring(2);
    block.type = 'h1';
    return 'h1';
  }
  if (text.startsWith('## ')) {
    block.text = text.substring(3);
    block.type = 'h2';
    return 'h2';
  }
  if (text.startsWith('### ')) {
    block.text = text.substring(4);
    block.type = 'h3';
    return 'h3';
  }
  block.type = 'paragraph';
  return 'paragraph';
};

export const createBlock = (text = '', type = 'paragraph', image = null) => {
  blockCounter++;
  return {
    id: `block-${Date.now()}-${blockCounter}`,
    text,
    type,
    image,
  };
};
