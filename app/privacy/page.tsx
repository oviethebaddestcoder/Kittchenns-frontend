import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowLeft, Shield, Lock, Eye, Database, UserCheck, Bell, Cookie, Globe } from "lucide-react"

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-8">
          <Link href="/auth/signup">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Sign Up
            </Button>
          </Link>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Privacy Policy</h1>
              <p className="text-muted-foreground">Last updated: January 2025</p>
            </div>
          </div>
          <p className="text-muted-foreground mt-4">
            At Quick Market, we take your privacy seriously. This policy explains how we collect, use, and protect your personal information.
          </p>
        </div>

        {/* Privacy Content */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-primary" />
                <CardTitle>1. Information We Collect</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                We collect information that you provide directly to us and information that is automatically collected when you use our services.
              </p>
              
              <h4 className="font-semibold mt-4 mb-2">Personal Information:</h4>
              <ul className="list-disc pl-6 space-y-1">
                <li>Name, email address, and phone number</li>
                <li>Delivery address and location preferences</li>
                <li>Payment information (processed securely through Paystack)</li>
                <li>Order history and preferences</li>
                <li>Account credentials (encrypted)</li>
              </ul>

              <h4 className="font-semibold mt-4 mb-2">Automatically Collected Information:</h4>
              <ul className="list-disc pl-6 space-y-1">
                <li>Device information and IP address</li>
                <li>Browser type and operating system</li>
                <li>Usage data and analytics</li>
                <li>Cookies and similar tracking technologies</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-primary" />
                <CardTitle>2. How We Use Your Information</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                We use the information we collect to provide, maintain, and improve our services. Specifically, we use your information to:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>Process and fulfill your orders</li>
                <li>Communicate with you about orders, deliveries, and service updates</li>
                <li>Provide customer support and respond to your inquiries</li>
                <li>Send marketing communications (with your consent)</li>
                <li>Improve our products, services, and user experience</li>
                <li>Prevent fraud and enhance security</li>
                <li>Comply with legal obligations</li>
                <li>Analyze usage patterns and trends</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-primary" />
                <CardTitle>3. Information Sharing and Disclosure</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                We do not sell your personal information. We may share your information only in the following circumstances:
              </p>
              
              <h4 className="font-semibold mt-4 mb-2">Service Providers:</h4>
              <ul className="list-disc pl-6 space-y-1">
                <li>Payment processors (Paystack) for secure transaction processing</li>
                <li>Delivery partners for order fulfillment</li>
                <li>Cloud storage providers for data hosting</li>
                <li>Analytics services to improve our platform</li>
              </ul>

              <h4 className="font-semibold mt-4 mb-2">Legal Requirements:</h4>
              <ul className="list-disc pl-6 space-y-1">
                <li>To comply with applicable laws and regulations</li>
                <li>To respond to legal requests and court orders</li>
                <li>To protect our rights, property, and safety</li>
                <li>To prevent fraud or illegal activities</li>
              </ul>

              <h4 className="font-semibold mt-4 mb-2">Business Transfers:</h4>
              <p className="text-sm">
                In the event of a merger, acquisition, or sale of assets, your information may be transferred to the acquiring entity.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-primary" />
                <CardTitle>4. Data Security</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                We implement industry-standard security measures to protect your personal information from unauthorized access, disclosure, alteration, and destruction.
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>Encryption of sensitive data in transit and at rest</li>
                <li>Secure authentication and access controls</li>
                <li>Regular security audits and updates</li>
                <li>Employee training on data protection</li>
                <li>Secure payment processing through PCI-DSS compliant providers</li>
              </ul>
              <p className="mt-3 text-sm text-muted-foreground">
                However, no method of transmission over the internet is 100% secure. While we strive to protect your information, we cannot guarantee absolute security.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Cookie className="h-5 w-5 text-primary" />
                <CardTitle>5. Cookies and Tracking Technologies</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                We use cookies and similar tracking technologies to enhance your experience on our platform.
              </p>
              
              <h4 className="font-semibold mt-4 mb-2">Types of Cookies We Use:</h4>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Essential Cookies:</strong> Required for the website to function properly</li>
                <li><strong>Performance Cookies:</strong> Help us understand how visitors use our site</li>
                <li><strong>Functionality Cookies:</strong> Remember your preferences and settings</li>
                <li><strong>Marketing Cookies:</strong> Track your visits to show relevant ads (with consent)</li>
              </ul>

              <p className="mt-3 text-sm">
                You can control cookies through your browser settings. However, disabling cookies may affect your ability to use certain features of our service.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-primary" />
                <CardTitle>6. Your Rights and Choices</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                You have certain rights regarding your personal information:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li><strong>Access:</strong> Request a copy of the personal data we hold about you</li>
                <li><strong>Correction:</strong> Update or correct inaccurate information</li>
                <li><strong>Deletion:</strong> Request deletion of your personal data (subject to legal requirements)</li>
                <li><strong>Opt-out:</strong> Unsubscribe from marketing communications at any time</li>
                <li><strong>Data Portability:</strong> Request your data in a portable format</li>
                <li><strong>Objection:</strong> Object to certain types of data processing</li>
              </ul>

              <div className="mt-4 p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium">To exercise these rights, contact us at:</p>
                <p className="text-sm mt-1">Email: privacy@quickmarket.ng</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" />
                <CardTitle>7. Marketing Communications</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                We may send you promotional emails, SMS, or push notifications about our products, services, and special offers.
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>You can opt-out of marketing communications at any time</li>
                <li>Click "unsubscribe" in our emails or adjust your account settings</li>
                <li>We will still send you transactional messages (order confirmations, delivery updates)</li>
                <li>Your consent preferences are respected and stored securely</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>8. Children's Privacy</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                Quick Market is not intended for children under 18 years of age. We do not knowingly collect personal information from children. If you are a parent or guardian and believe your child has provided us with personal information, please contact us immediately.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>9. Data Retention</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                We retain your personal information for as long as necessary to:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>Provide our services to you</li>
                <li>Comply with legal obligations</li>
                <li>Resolve disputes and enforce agreements</li>
                <li>Maintain business records as required by law</li>
              </ul>
              <p className="mt-3 text-sm">
                When information is no longer needed, we securely delete or anonymize it.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>10. Third-Party Links</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                Our service may contain links to third-party websites or services. We are not responsible for the privacy practices of these third parties. We encourage you to read their privacy policies before providing any personal information.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>11. International Data Transfers</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                Your information may be transferred to and processed in countries other than Nigeria. We ensure that appropriate safeguards are in place to protect your data in accordance with this Privacy Policy.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>12. Changes to This Privacy Policy</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>
                We may update this Privacy Policy from time to time. We will notify you of significant changes by:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>Posting the updated policy on our website</li>
                <li>Updating the "Last updated" date</li>
                <li>Sending you an email notification (for material changes)</li>
              </ul>
              <p className="mt-3 text-sm">
                Your continued use of our services after changes constitute acceptance of the updated Privacy Policy.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>13. Contact Us</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p>If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:</p>
              <div className="mt-4 space-y-2">
                <div className="flex items-start gap-2">
                  <span className="font-medium min-w-[80px]">Email:</span>
                  <span className="text-primary">privacy@quickmarket.ng</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium min-w-[80px]">Support:</span>
                  <span className="text-primary">support@quickmarket.ng</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium min-w-[80px]">Phone:</span>
                  <span>+234 (0) 123 456 7890</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium min-w-[80px]">Address:</span>
                  <span>Quick Market HQ, Lagos, Nigeria</span>
                </div>
              </div>

              <div className="mt-6 p-4 bg-primary/5 border border-primary/20 rounded-lg">
                <p className="text-sm font-medium text-primary mb-2">🛡️ Your Privacy Matters</p>
                <p className="text-sm text-muted-foreground">
                  We are committed to protecting your privacy and handling your data responsibly. If you have any concerns about how your information is being used, please don't hesitate to reach out to us.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer Actions */}
        <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link href="/terms">
            <Button variant="outline" size="lg">
              View Terms of Service
            </Button>
          </Link>
          <Link href="/auth/signup">
            <Button size="lg">
              I Understand - Continue to Sign Up
            </Button>
          </Link>
        </div>

        {/* Quick Summary */}
        <div className="mt-8 p-6 bg-muted rounded-lg">
          <h3 className="font-semibold text-lg mb-3">Privacy at a Glance</h3>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <Shield className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">We protect your data</p>
                <p className="text-muted-foreground text-xs">Industry-standard encryption</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Lock className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Secure payments</p>
                <p className="text-muted-foreground text-xs">PCI-DSS compliant processing</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <UserCheck className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">You have control</p>
                <p className="text-muted-foreground text-xs">Access, update, or delete your data</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Eye className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Transparency</p>
                <p className="text-muted-foreground text-xs">Clear about how we use your info</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}