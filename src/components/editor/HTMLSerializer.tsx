import { Editor, Node, Element as SlateElement, Text } from 'slate';
import { BlockType } from '../../enums/BlockType';
import {
  BlockInfo,
  ImageBlockInfo,
  BulletBlockInfo,
} from '../../classes/BlockInfo';
import katex from 'katex';

const getBulletSymbol = (level: number): string => {
  if (level % 4 === 0) return '●';
  if (level % 4 === 1) return '○';
  if (level % 4 === 2) return '■';
  return '□';
};

const serializeNode = (node: Node): string => {
  if (Text.isText(node)) {
    let text = node.text;
    if (node.bold) {
      text = `<span class="font-bold">${text}</span>`;
    }
    if (node.italic) {
      text = `<span class="italic">${text}</span>`;
    }
    if (node.underline) {
      text = `<span class="underline">${text}</span>`;
    }
    return text;
  }

  const children = node.children.map((n) => serializeNode(n)).join('');

  if (!SlateElement.isElement(node)) return children;

  switch (node.type) {
    case BlockType.TITLE:
      return `<div class="text-3xl font-bold mb-8 text-center">${children}</div>`;
    case BlockType.H1:
      return `<div class="text-2xl font-bold mb-6">${children}</div>`;
    case BlockType.H2:
      return `<div class="text-xl font-bold mb-4">${children}</div>`;
    case BlockType.H3:
      return `<div class="text-lg font-bold mb-3">${children}</div>`;
    case BlockType.IMAGE:
      const imageInfo = node.block as ImageBlockInfo;
      return `<div class="flex justify-center items-center my-6">
        <img src="${imageInfo.image}" class="max-w-full max-h-full" alt="document" />
      </div>`;
    case BlockType.FORMULA:
      const formulaInfo = node.block as BlockInfo;
      const latex = formulaInfo.block.children[0].text;
      const renderedFormula = katex.renderToString(latex, {
        displayMode: true,
        throwOnError: false,
        output: 'mathml',
      });
      return `<div class="formula-block">${renderedFormula}</div>`;
    case BlockType.BULLET:
      const indentLevel = (node.block as BulletBlockInfo).level || 0;
      const bulletSymbol = getBulletSymbol(indentLevel);
      return `<div class="flex items-start w-full pl-${indentLevel * 4} mb-2">
        <span class="mr-2 select-none text-[10px] mt-1.5 flex-shrink-0">${bulletSymbol}</span>
        <div class="flex-grow">${children}</div>
      </div>`;
    default:
      return `<div class="text-base mb-4">${children}</div>`;
  }
};

export const serializeToHTML = (editor: Editor): string => {
  const nodes = editor.children;
  const content = nodes.map((node) => serializeNode(node)).join('\n');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <script src="https://cdn.tailwindcss.com"></script>
    <title>Exported Document</title>
</head>
<body class="max-w-4xl mx-auto p-8">
    ${content}
</body>
</html>`;
};
