import { BulletBlockInfo, CodeBlockInfo } from '../../classes/BlockInfo';
import { CustomElement } from '../../types/slate';
import '../../styles/TextBlockStyles.css';
import { Highlight, themes } from 'prism-react-renderer';
import { Node } from 'slate';

interface BulletBlockProps {
  element: CustomElement;
  children: React.ReactNode;
}
export const BulletBlock: React.FC<BulletBlockProps> = ({
  element,
  children,
}) => {
  const indentLevel = (element.block as BulletBlockInfo).level || 0;
  const indentClass = `indent-${indentLevel}`;

  const getBulletSymbol = (level: number): string => {
    if (level % 4 === 0) return '●';
    if (level % 4 === 1) return '○';
    if (level % 4 === 2) return '■';
    return '□';
  };

  return (
    <div className={`items-start ${indentClass} w-full`}>
      <span
        contentEditable={false}
        suppressContentEditableWarning
        className="mr-2 select-none text-[10px] mt-1.5 flex-shrink-0"
      >
        {getBulletSymbol(indentLevel)}
      </span>
      {children}
    </div>
  );
};

interface CodeBlockProps {
  element: CustomElement;
  children: React.ReactNode;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ element, children }) => {
  const language = (element.block as CodeBlockInfo).language || 'plaintext';
  const code = element.children.map((child) => Node.string(child)).join('\n');
  const isDarkMode = document.documentElement.classList.contains('dark');

  return (
    <div className="relative my-2 rounded-md bg-gray-100 dark:bg-gray-800 font-mono text-sm">
      <div className="absolute right-3 top-2 text-xs text-gray-500 dark:text-gray-400">
        {language}
      </div>
      <div contentEditable={false} suppressContentEditableWarning>
        <Highlight
          theme={isDarkMode ? themes.vsDark : themes.vsLight}
          code={code}
          language={language}
        >
          {({ className, style, tokens, getLineProps, getTokenProps }) => (
            <pre className="mt-4 overflow-x-auto p-3">
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })}>
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </div>
              ))}
            </pre>
          )}
        </Highlight>
      </div>
      <div className="hidden">{children}</div>
    </div>
  );
};
