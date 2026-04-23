"use client";

import { motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@exproof/ui";
import { ReactNode } from "react";
import Image from "next/image";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  showAnimation?: boolean;
}

export function AuthCard({
  title,
  description,
  children,
  showAnimation = true,
}: AuthCardProps) {
  const content = (
    <Card className="w-full max-w-md border-gray-200 dark:border-gray-700 shadow-lg">
      <CardHeader className="text-center pb-2">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
          <Image
            src="/brand/isologo_desarrollado.webp"
            alt="ExProof"
            width={56}
            height={56}
            priority
            className="h-14 w-14 object-contain"
          />
        </div>
        <CardTitle className="text-2xl font-bold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );

  if (showAnimation) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        {content}
      </motion.div>
    );
  }

  return content;
}
