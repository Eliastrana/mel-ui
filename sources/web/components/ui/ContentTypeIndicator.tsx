import React from "react";

interface WordDisplayProps {
  word: string;
  color: string;
}

const ContentTypeIndicator: React.FC<WordDisplayProps> = ({ word, color }) => {
  return (
    <div
      className="mb-4 inline-flex max-w-full items-center rounded-md px-3 py-1.5 italic"
      style={{ backgroundColor: color }}
    >
      <span className="max-w-full text-pretty break-words text-base leading-tight text-white [overflow-wrap:anywhere] sm:text-lg md:text-2xl lg:text-4xl">
        {word}
      </span>
    </div>
  );
};

export default ContentTypeIndicator;
