import { BlockType, StatusType } from '../enums';

/**
 * Base Block class representing a block of content
 */
class BlockInfo {
  constructor({
    id = crypto.randomUUID(),
    type = BlockType.TEXT,
    source = '',
    status = StatusType.ACCEPTED,
  } = {}) {
    this.id = id;
    this.type = type;
    this.source = source;
    this.status = status;
  }

  /**
   * Updates the block's content
   * @param {string} newSource - The new content
   */
  updateSource(newSource: string) {
    this.source = newSource;
  }

  /**
   * Updates the block's status
   * @param {string} newStatus - The new status ('accepted', 'pending', 'old')
   */
  updateStatus(newStatus: StatusType) {
    this.status = newStatus;
  }

  /**
   * Creates a clone of the block
   * @returns {Block} A new Block instance with the same properties
   */
  clone() {
    return new BlockInfo({
      id: crypto.randomUUID(), // Generate new ID for clone
      type: this.type,
      source: this.source,
      status: this.status,
    });
  }
}

class TextBlock extends BlockInfo {
  constructor({
    id = crypto.randomUUID(),
    type = BlockType.PARAGRAPH,
    source = '',
    status = StatusType.ACCEPTED,
    text = '',
  } = {}) {
    super({ id, type, source, status });
    this.text = text;
  }

  /**
   * Updates the block's text
   * @param {string} newText - The new text
   * @example
   * block.updateText("Hello world");
   */
  updateText(newText: string) {
    this.text = newText;
  }
}

class ImageBlock extends BlockInfo {
  constructor({
    id = crypto.randomUUID(),
    type = BlockType.IMAGE,
    source = '',
    status = StatusType.ACCEPTED,
    image = '',
  } = {}) {
    super({ id, type, source, status });
    this.image = image;
  }

  /**
   * Updates the block's image
   * @param {string} newImage - The new image
   */
  updateImage(newImage: string) {
    this.image = newImage;
  }
}

class FormulaBlock extends BlockInfo {
  constructor({
    id = crypto.randomUUID(),
    type = BlockType.FORMULA,
    source = '',
    status = StatusType.ACCEPTED,
    formula = '',
  } = {}) {
    super({ id, type, source, status });
    this.formula = formula;
  }

  /**
   * Updates the block's formula
   * @param {string} newFormula - The new formula
   */
  updateFormula(newFormula: string) {
    this.formula = newFormula;
  }
}

class RichTextBlock extends BlockInfo {
  constructor({
    id = crypto.randomUUID(),
    source = '',
    text = '',
    type = BlockType.RICHTEXT,
    status = StatusType.ACCEPTED,
  } = {}) {
    super({ id, type, source, status });
    this.text = text;
  }

  /**
   * Updates the block's text
   * @param {string} newText - The new text
   * @example
   * block.updateText("<span>Hello world</span>");
   */
  updateText(newText: string) {
    this.text = newText;
  }
}

export { BlockInfo, TextBlock, ImageBlock, FormulaBlock, RichTextBlock };
