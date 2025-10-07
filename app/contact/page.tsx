"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mail, Phone, MapPin, Clock, MessageCircle, ArrowLeft } from "lucide-react";

export default function ContactPage() {
  const router = useRouter();

  const contactInfo = {
    email: "support@meergeafrica.com",
    phone: "+234 901 234 5678",
    address: "Lagos, Nigeria",
    hours: "Mon - Fri: 8:00 AM - 6:00 PM"
  };

  const handleDirectEmail = () => {
    window.location.href = `mailto:${contactInfo.email}`;
  };

  const handleDirectCall = () => {
    window.location.href = `tel:${contactInfo.phone.replace(/\s/g, '')}`;
  };

  const handleGoBack = () => {
    router.back();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white pt-20 pb-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with Back Button */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="ghost"
              onClick={handleGoBack}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </Button>
            <div className="flex-1"></div>
          </div>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Contact Us</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Get in touch with our team. We're here to help you with any questions about our services.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contact Information */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Get in Touch</CardTitle>
                <CardDescription>
                  Reach out to us through any of these channels
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Email */}
                <div className="flex items-start gap-4 p-3 rounded-lg border border-gray-200 hover:border-primary/50 transition-colors">
                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Mail className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Email Us</h3>
                    <p className="text-gray-600 text-sm">{contactInfo.email}</p>
                    <Button 
                      variant="link" 
                      className="p-0 h-auto text-blue-600 hover:text-blue-700"
                      onClick={handleDirectEmail}
                    >
                      Send email directly
                    </Button>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-4 p-3 rounded-lg border border-gray-200 hover:border-primary/50 transition-colors">
                  <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <Phone className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Call Us</h3>
                    <p className="text-gray-600 text-sm">{contactInfo.phone}</p>
                    <Button 
                      variant="link" 
                      className="p-0 h-auto text-green-600 hover:text-green-700"
                      onClick={handleDirectCall}
                    >
                      Call now
                    </Button>
                  </div>
                </div>

                {/* Address */}
                <div className="flex items-start gap-4 p-3 rounded-lg border border-gray-200 hover:border-primary/50 transition-colors">
                  <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Our Location</h3>
                    <p className="text-gray-600 text-sm">{contactInfo.address}</p>
                  </div>
                </div>

                {/* Hours */}
                <div className="flex items-start gap-4 p-3 rounded-lg border border-gray-200 hover:border-primary/50 transition-colors">
                  <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                    <Clock className="h-5 w-5 text-orange-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Business Hours</h3>
                    <p className="text-gray-600 text-sm">{contactInfo.hours}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Support & FAQ */}
          <div className="space-y-6">
            {/* Quick Support Card */}
            <Card className="bg-gradient-to-br from-primary to-primary/90 text-white">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <MessageCircle className="h-5 w-5" />
                  Quick Support
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-primary-foreground/90 text-sm mb-4">
                  Need immediate assistance? Our support team typically responds within 2 hours during business hours.
                </p>
                <Button 
                  className="w-full bg-white text-primary hover:bg-gray-100"
                  onClick={handleDirectEmail}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Email Support
                </Button>
              </CardContent>
            </Card>

            {/* FAQ Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Common Questions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-900">How quickly do you respond?</h4>
                  <p className="text-gray-600 text-sm">We typically respond to all inquiries within 2-4 hours during business hours.</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Can I change my subscription plan?</h4>
                  <p className="text-gray-600 text-sm">Yes, you can upgrade or downgrade your subscription at any time from your dashboard.</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Do you offer bulk discounts?</h4>
                  <p className="text-gray-600 text-sm">Yes, we offer special pricing for bulk orders and enterprise customers. Contact us for details.</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">What areas do you serve?</h4>
                  <p className="text-gray-600 text-sm">We currently serve Lagos areas including Yaba, Lekki, Ikeja, and Surulere with plans to expand.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Bottom Go Back Button */}
        <div className="text-center mt-8">
          <Button
            variant="outline"
            onClick={handleGoBack}
            className="flex items-center gap-2 mx-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
}