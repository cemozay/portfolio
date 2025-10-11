"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { useState, useEffect } from "react";

interface LogoProps {
  className?: string;
  width?: number;
  height?: number;
  priority?: boolean;
}

export default function Logo({
  className = "",
  width = 40,
  height = 40,
  priority = false,
}: LogoProps) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const checkTheme = () => {
      const isDarkMode = document.documentElement.classList.contains("dark");
      setIsDark(isDarkMode);
    };

    // Check initial theme
    checkTheme();

    // Listen for theme changes
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // Don't render until mounted to avoid hydration mismatch
  if (!mounted) {
    return (
      <div
        className={`bg-gray-200 dark:bg-gray-700 animate-pulse rounded ${className}`}
        style={{ width, height }}
      />
    );
  }

  return (
    <motion.div
      className={`relative ${className}`}
      whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
    >
      <Image
        src={isDark ? "/logo-dark.png" : "/logo-light.png"}
        alt="Yunus Cem Özay Logo"
        width={width}
        height={height}
        priority={priority}
        className="transition-opacity duration-300"
        style={{
          objectFit: "contain",
        }}
      />
    </motion.div>
  );
}
