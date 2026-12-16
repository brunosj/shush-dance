import Link from 'next/link';
import React from 'react';

type ButtonVariant = 'default' | 'solid' | 'text';

interface ButtonProps {
  href?: string;
  target?: string;
  label: string;
  textStyles?: string;
  onClick?: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  default: 'btn-outline',
  solid: 'btn-solid',
  text: 'btn-quiet',
};

const Button: React.FC<ButtonProps> = ({
  href,
  target = '',
  label,
  textStyles = '',
  onClick,
  disabled = false,
  variant = 'default',
}) => {
  const base = `${variantClasses[variant]} ${textStyles}`.trim();
  const disabledStyles = 'opacity-50 cursor-not-allowed';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${base} ${disabled ? disabledStyles : ''}`}
        disabled={disabled}
      >
        {label}
      </button>
    );
  }

  if (disabled) {
    return (
      <span className={`${base} ${disabledStyles}`} aria-disabled>
        {label}
      </span>
    );
  }

  if (variant === 'text' && !href) {
    return <span className={base}>{label}</span>;
  }

  return (
    <Link href={href || '#'} target={target || undefined}>
      <span className={base}>{label}</span>
    </Link>
  );
};

export default Button;
