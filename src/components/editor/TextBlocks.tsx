import { BulletBlockInfo } from '../../classes/BlockInfo';
import { CustomElement } from '../../types/slate';
import '../../styles/TextBlockStyles.css';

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
    <div className={`flex items-start ${indentClass} w-full`}>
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
