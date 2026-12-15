import React, { useState } from 'react';

interface IconWithLoadingProps {
  src: string;
  alt: string;
  fallbackIcon: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}

const IconWithLoading: React.FC<IconWithLoadingProps> = ({
  src,
  alt,
  fallbackIcon,
  style,
  className
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleImageLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (hasError) {
    return <>{fallbackIcon}</>;
  }

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      {isLoading && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 1,
          }}
        >
          <div
            style={{
              width: '20px',
              height: '20px',
              border: '2px solid #f3f3f3',
              borderTop: '2px solid #3498db',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        style={{
          ...style,
          opacity: isLoading ? 0.3 : 1,
          transition: 'opacity 0.3s ease',
        }}
        className={className}
        onLoad={handleImageLoad}
        onError={handleImageError}
      />
      <style>{`
        @keyframes spin {
          0% { transform: translate(-50%, -50%) rotate(0deg); }
          100% { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default IconWithLoading;
