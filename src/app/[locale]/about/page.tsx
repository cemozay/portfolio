"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import {
  personalInfo,
  education,
  experience,
  interests,
  languages,
} from "@/data/personal";
import {
  MapPin,
  Calendar,
  GraduationCap,
  Briefcase,
  Heart,
  Languages,
} from "lucide-react";

export default function AboutPage() {
  const t = useTranslations("about");

  return (
    <div className="scanlines min-h-screen py-20 px-4 sm:px-6 lg:px-8 scroll-snap-align-start scroll-snap-type-y-mandatory">
      <div className="max-w-7xl mx-auto">
        {/* Page Header */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="font-mono font-bold text-4xl sm:text-5xl lg:text-6xl text-retro-primary dark:text-retro-text-dark mb-4">
            {t("title")}
          </h1>
          <p className="font-mono text-lg text-retro-text dark:text-retro-text-dark">
            {t("subtitle")}
          </p>
        </motion.div>

        {/* About Section */}
        <motion.div
          className="mb-16"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Card className="text-center">
            {/* Avatar */}
            <div className="w-64 h-64 mx-auto mb-6 border-4 border-retro-primary dark:border-retro-border-dark bg-retro-bg dark:bg-retro-bg-dark pixel-glow overflow-hidden">
              <img
                src="/images/profile/profile.png"
                alt={personalInfo.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const fallback = document.createElement("div");
                  fallback.className =
                    "w-full h-full bg-retro-primary/20 flex items-center justify-center font-mono text-4xl text-retro-primary dark:text-retro-text-dark";
                  fallback.textContent = personalInfo.name.charAt(0);
                  e.currentTarget.parentElement?.appendChild(fallback);
                }}
              />
            </div>

            <h2 className="font-mono font-bold text-2xl text-retro-primary dark:text-retro-text-dark mb-4">
              {personalInfo.name}
            </h2>

            <div className="flex items-center justify-center mb-4">
              <MapPin
                size={16}
                className="mr-2 text-retro-primary dark:text-retro-text-dark"
              />
              <span className="font-mono text-retro-text dark:text-retro-text-dark">
                {personalInfo.location}
              </span>
            </div>

            <p className="font-mono text-retro-text dark:text-retro-text-dark leading-relaxed max-w-3xl mx-auto">
              {t("description")}
            </p>
          </Card>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Left Column - Education & Languages */}
          <div className="h-full">
            <Card className="h-full">
              <div className="flex flex-col space-y-8">
                {/* Education */}
                <motion.div
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6 }}
                >
                  <div className="flex items-center mb-6">
                    <GraduationCap
                      size={24}
                      className="mr-3 text-retro-primary dark:text-retro-text-dark"
                    />
                    <h3 className="font-mono font-bold text-xl text-retro-primary dark:text-retro-text-dark">
                      {t("education.title")}
                    </h3>
                  </div>

                  {education.map((edu, index) => {
                    const key = index === 0 ? "university" : "highschool";
                    return (
                      <div key={index} className="mb-4 last:mb-0">
                        <div className="font-mono font-bold text-retro-text dark:text-retro-text-dark mb-1">
                          {t(`education.items.${key}.degree`)}
                        </div>
                        <div className="font-mono text-sm text-retro-primary dark:text-retro-text-dark mb-1">
                          {t(`education.items.${key}.school`)}
                        </div>
                        <div className="flex items-center text-sm text-retro-text dark:text-retro-text-dark">
                          <Calendar size={14} className="mr-2" />
                          {t(`education.items.${key}.year`)}
                        </div>
                      </div>
                    );
                  })}
                </motion.div>

                {/* Divider */}
                <div className="border-t-2 border-retro-primary dark:border-retro-border-dark my-6"></div>

                {/* Languages */}
                <motion.div
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                >
                  <div className="flex items-center mb-6">
                    <Languages
                      size={24}
                      className="mr-3 text-retro-primary dark:text-retro-text-dark"
                    />
                    <h3 className="font-mono font-bold text-xl text-retro-primary dark:text-retro-text-dark">
                      {t("languages.title")}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {languages.map((lang, index) => {
                      const keys = ["turkish", "english", "french"];
                      const key = keys[index];
                      return (
                        <div
                          key={index}
                          className="flex justify-between items-center"
                        >
                          <div className="font-mono font-bold text-retro-text dark:text-retro-text-dark">
                            {t(`languages.items.${key}.language`)}
                          </div>
                          <div className="font-mono text-sm text-retro-primary dark:text-retro-text-dark">
                            {t(`languages.items.${key}.level`)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            </Card>
          </div>

          {/* Right Column - Experience */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="h-full"
          >
            <Card className="w-full h-full">
              <div className="flex items-center mb-6">
                <Briefcase
                  size={24}
                  className="mr-3 text-retro-primary dark:text-retro-text-dark"
                />
                <h3 className="font-mono font-bold text-xl text-retro-primary dark:text-retro-text-dark">
                  {t("experience.title")}
                </h3>
              </div>

              <div className="space-y-6">
                {experience.map((exp, index) => {
                  const key = index === 0 ? "fullstack" : "junior";
                  return (
                    <div key={index}>
                      <div className="font-mono font-bold text-retro-text dark:text-retro-text-dark mb-1">
                        {t(`experience.items.${key}.title`)}
                      </div>
                      <div className="font-mono text-sm text-retro-primary dark:text-retro-text-dark mb-1">
                        {t(`experience.items.${key}.company`)}
                      </div>
                      <div className="flex items-center text-sm text-retro-text dark:text-retro-text-dark mb-3">
                        <Calendar size={14} className="mr-2" />
                        {t(`experience.items.${key}.period`)}
                      </div>
                      <p className="font-mono text-sm text-retro-text dark:text-retro-text-dark mb-3">
                        {t(`experience.items.${key}.description`)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {exp.technologies.map((tech) => (
                          <Badge key={tech} variant="secondary" size="sm">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </motion.div>
        </div>

        {/* Interests */}
        <motion.div
          className="mt-16"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
        >
          <Card>
            <div className="flex items-center mb-6">
              <Heart
                size={24}
                className="mr-3 text-retro-primary dark:text-retro-text-dark"
              />
              <h3 className="font-mono font-bold text-xl text-retro-primary dark:text-retro-text-dark">
                {t("interests.title")}
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {interests.map((interest, index) => {
                const keys = [
                  "gamedev",
                  "webdev",
                  "mobiledev",
                  "gaming",
                  "movies",
                  "learning",
                ];
                const key = keys[index];
                return (
                  <motion.div
                    key={index}
                    className="text-center p-4 border-2 border-retro-primary dark:border-retro-border-dark bg-retro-bg dark:bg-retro-bg-dark hover:border-retro-accent dark:hover:border-retro-accent transition-all duration-200"
                    whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    viewport={{ once: true }}
                  >
                    <div className="text-3xl mb-3">{interest.icon}</div>
                    <h4 className="font-mono font-bold text-retro-text dark:text-retro-text-dark mb-2">
                      {t(`interests.items.${key}.name`)}
                    </h4>
                    <p className="font-mono text-sm text-retro-text dark:text-retro-text-dark">
                      {t(`interests.items.${key}.description`)}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
