"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit" | "reset";
}

export default function Button({
  children,
  onClick,
  variant = "primary",
  size = "md",
  disabled = false,
  className = "",
  type = "button",
}: ButtonProps) {
  const baseClasses =
    "font-mono font-bold text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer relative overflow-hidden";

  const variantClasses = {
    primary:
      "bg-[var(--primary)] text-[var(--background)] border-2 border-[var(--primary)] hover:bg-[var(--accent)] hover:border-[var(--accent)] pixel-glow",
    secondary:
      "bg-[var(--background)] text-[var(--primary)] border-2 border-[var(--primary)] hover:bg-[var(--primary)] hover:text-[var(--background)]",
    outline:
      "bg-transparent text-[var(--primary)] border-2 border-[var(--primary)] hover:bg-[var(--primary)] hover:text-[var(--background)]",
  };

  const sizeClasses = {
    sm: "px-3 py-2 text-xs",
    md: "px-6 py-3 text-sm",
    lg: "px-8 py-4 text-base",
  };

  const disabledClasses = disabled ? "opacity-50 cursor-not-allowed" : "";

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${disabledClasses} ${className}`}
      whileHover={
        !disabled ? { scale: 1.05, transition: { duration: 0.2 } } : {}
      }
      whileTap={!disabled ? { scale: 0.95, transition: { duration: 0.2 } } : {}}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <span className="relative z-10 flex items-center justify-center">
        {children}
      </span>
      {!disabled && (
        <motion.div
          className="absolute inset-0 bg-[var(--accent)] opacity-0"
          whileHover={{ opacity: 0.1, transition: { duration: 0.2 } }}
          transition={{ duration: 0.2 }}
        />
      )}
    </motion.button>
  );
}
