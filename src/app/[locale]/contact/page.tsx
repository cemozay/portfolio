"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import emailjs from "@emailjs/browser";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { personalInfo } from "@/data/personal";
import { emailjsConfig } from "@/config/emailjs";
import { Mail, Linkedin, MapPin, CheckCircle, XCircle } from "lucide-react";

export default function ContactPage() {
  const t = useTranslations("contact");
  const tForm = useTranslations("contact.form");
  const tSocial = useTranslations("contact.social");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = tForm("validation.required");
    }

    if (!formData.email.trim()) {
      newErrors.email = tForm("validation.required");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = tForm("validation.email");
    }

    if (!formData.subject.trim()) {
      newErrors.subject = tForm("validation.required");
    }

    if (!formData.message.trim()) {
      newErrors.message = tForm("validation.required");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus("idle");

    try {
      const templateParams = {
        from_name: formData.name,
        from_email: formData.email,
        subject: formData.subject,
        message: formData.message,
        to_email: personalInfo.email,
      };

      await emailjs.send(
        emailjsConfig.serviceId,
        emailjsConfig.templateId,
        templateParams,
        emailjsConfig.publicKey
      );

      setSubmitStatus("success");
      setFormData({
        name: "",
        email: "",
        subject: "",
        message: "",
      });

      // Reset success message after 5 seconds
      setTimeout(() => {
        setSubmitStatus("idle");
      }, 5000);
    } catch (error) {
      console.error("EmailJS error:", error);
      setSubmitStatus("error");

      // Reset error message after 5 seconds
      setTimeout(() => {
        setSubmitStatus("idle");
      }, 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const socialLinks = [
    {
      name: tSocial("email"),
      icon: Mail,
      href: `mailto:${personalInfo.email}`,
      color: "text-red-500",
    },
    {
      name: tSocial("linkedin"),
      icon: Linkedin,
      href: `https://linkedin.com/in/${personalInfo.linkedin}`,
      color: "text-blue-600",
    },
  ];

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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Card>
              <h2 className="font-mono font-bold text-2xl text-retro-primary dark:text-retro-text-dark mb-6">
                {tForm("send")}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="name"
                    className="block font-mono text-sm text-retro-text dark:text-retro-text-dark mb-2"
                  >
                    {tForm("name")}
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 bg-retro-bg dark:bg-retro-bg-dark border-2 text-retro-text dark:text-retro-text-dark font-mono focus:outline-none transition-colors duration-300 ${
                      errors.name
                        ? "border-red-500 dark:border-red-500"
                        : "border-retro-primary dark:border-retro-border-dark focus:border-retro-accent dark:focus:border-retro-accent"
                    }`}
                  />
                  {errors.name && (
                    <p className="mt-1 text-sm text-red-500 font-mono">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block font-mono text-sm text-retro-text dark:text-retro-text-dark mb-2"
                  >
                    {tForm("email")}
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 bg-retro-bg dark:bg-retro-bg-dark border-2 text-retro-text dark:text-retro-text-dark font-mono focus:outline-none transition-colors duration-300 ${
                      errors.email
                        ? "border-red-500 dark:border-red-500"
                        : "border-retro-primary dark:border-retro-border-dark focus:border-retro-accent dark:focus:border-retro-accent"
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-500 font-mono">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="subject"
                    className="block font-mono text-sm text-retro-text dark:text-retro-text-dark mb-2"
                  >
                    {tForm("subject")}
                  </label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 bg-retro-bg dark:bg-retro-bg-dark border-2 text-retro-text dark:text-retro-text-dark font-mono focus:outline-none transition-colors duration-300 ${
                      errors.subject
                        ? "border-red-500 dark:border-red-500"
                        : "border-retro-primary dark:border-retro-border-dark focus:border-retro-accent dark:focus:border-retro-accent"
                    }`}
                  />
                  {errors.subject && (
                    <p className="mt-1 text-sm text-red-500 font-mono">
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="block font-mono text-sm text-retro-text dark:text-retro-text-dark mb-2"
                  >
                    {tForm("message")}
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    rows={6}
                    className={`w-full px-4 py-3 bg-retro-bg dark:bg-retro-bg-dark border-2 text-retro-text dark:text-retro-text-dark font-mono focus:outline-none transition-colors duration-300 resize-vertical ${
                      errors.message
                        ? "border-red-500 dark:border-red-500"
                        : "border-retro-primary dark:border-retro-border-dark focus:border-retro-accent dark:focus:border-retro-accent"
                    }`}
                  />
                  {errors.message && (
                    <p className="mt-1 text-sm text-red-500 font-mono">
                      {errors.message}
                    </p>
                  )}
                </div>

                {/* Success/Error Messages */}
                {submitStatus === "success" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center p-4 bg-green-100 dark:bg-green-900/20 border-2 border-green-500 text-green-700 dark:text-green-400"
                  >
                    <CheckCircle size={20} className="mr-3" />
                    <span className="font-mono">{tForm("success")}</span>
                  </motion.div>
                )}

                {submitStatus === "error" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center p-4 bg-red-100 dark:bg-red-900/20 border-2 border-red-500 text-red-700 dark:text-red-400"
                  >
                    <XCircle size={20} className="mr-3" />
                    <span className="font-mono">{tForm("error")}</span>
                  </motion.div>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? tForm("sending") : tForm("send")}
                </Button>
              </form>
            </Card>
          </motion.div>

          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Card>
              <h2 className="font-mono font-bold text-2xl text-retro-primary dark:text-retro-text-dark mb-6">
                {t("getInTouch")}
              </h2>

              <p className="font-mono text-retro-text dark:text-retro-text-dark mb-8 leading-relaxed">
                {t("description")}
              </p>

              {/* Contact Details */}
              <div className="space-y-6 mb-8">
                <div className="flex items-center">
                  <MapPin
                    size={20}
                    className="mr-4 text-retro-primary dark:text-retro-text-dark"
                  />
                  <span className="font-mono text-retro-text dark:text-retro-text-dark">
                    {personalInfo.location}
                  </span>
                </div>

                <div className="flex items-center">
                  <Mail
                    size={20}
                    className="mr-4 text-retro-primary dark:text-retro-text-dark"
                  />
                  <a
                    href={`mailto:${personalInfo.email}`}
                    className="font-mono text-retro-text dark:text-retro-text-dark hover:text-retro-primary dark:hover:text-retro-primary transition-colors duration-300"
                  >
                    {personalInfo.email}
                  </a>
                </div>
              </div>

              {/* Social Links */}
              <div>
                <h3 className="font-mono text-lg text-retro-primary dark:text-retro-text-dark mb-4">
                  {t("contactMe")}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {socialLinks.map((social) => (
                    <motion.a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 border-2 border-retro-primary dark:border-retro-border-dark bg-retro-bg dark:bg-retro-bg-dark hover:border-retro-accent dark:hover:border-retro-accent hover:bg-retro-primary/10 dark:hover:bg-retro-primary/10 transition-all duration-200"
                      whileHover={{
                        scale: 1.05,
                        transition: { duration: 0.2 },
                      }}
                      whileTap={{ scale: 0.95, transition: { duration: 0.2 } }}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4 }}
                    >
                      <social.icon
                        size={20}
                        className={`mr-3 ${social.color}`}
                      />
                      <span className="font-mono text-sm text-retro-text dark:text-retro-text-dark">
                        {social.name}
                      </span>
                    </motion.a>
                  ))}
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
