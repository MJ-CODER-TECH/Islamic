import { useEffect, useState } from "react";
import { Save } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, {
  CardBody,
  CardFooter,
  CardHeader,
} from "../../components/common/Card";
import Button from "../../components/common/Button";
import { Input, Textarea, FormGrid } from "../../components/forms/FormControls";
import {
  LoadingState,
  ErrorState,
  PlaceholderNotice,
} from "../../components/common/States";

import { organizationService } from "../../services/centerService";
import { useToast } from "../../context/ToastContext";

const emptyContact = {
  email: "",
  phone: "",
  alternatePhone: "",
  whatsapp: "",
  address: "",
  city: "",
  state: "",
  country: "",
  postalCode: "",
  mapUrl: "",
  officeHours: "",
  socialLinks: [],
  contactFormEnabled: true,
};

export function ContactInfo() {
  const [contact, setContact] = useState(emptyContact);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const toast = useToast();

  useEffect(() => {
    let mounted = true;

    async function loadContact() {
      try {
        setLoading(true);
        setError(null);

        const response = await organizationService.getSection("contact");

        if (!mounted) return;

        const sectionData = response?.data || {};

        setContact({
          ...emptyContact,
          ...sectionData,
        });
      } catch (err) {
        if (!mounted) return;

        setError(err?.message || "Failed to load contact information.");
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadContact();

    return () => {
      mounted = false;
    };
  }, []);

  const setField = (field, value) => {
    setContact((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const saveContact = async () => {
    try {
      setSaving(true);

      // Only fields supported by backend WEBSITE_SECTIONS.contact
      const payload = {
        email: contact.email,
        phone: contact.phone,
        alternatePhone: contact.alternatePhone,
        whatsapp: contact.whatsapp,
        address: contact.address,
        city: contact.city,
        state: contact.state,
        country: contact.country,
        postalCode: contact.postalCode,
        mapUrl: contact.mapUrl,
        officeHours: contact.officeHours,
        socialLinks: Array.isArray(contact.socialLinks)
          ? contact.socialLinks
          : [],
        contactFormEnabled: Boolean(contact.contactFormEnabled),
      };

      await organizationService.updateSection("contact", payload);

      toast.success("Contact information saved.");
    } catch (err) {
      toast.error(err?.message || "Failed to save contact information.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading contact information…" />;
  }

  if (error) {
    return (
      <ErrorState title="Unable to load contact information" message={error} />
    );
  }

  return (
    <>
      <PageHeader
        title="Contact Information"
        description="Single source of contact details used by the website contact page and the app contact screen."
        actions={
          <Button icon={Save} loading={saving} onClick={saveContact}>
            Save changes
          </Button>
        }
      />

      <PlaceholderNotice className="mb-4">
        Placeholder contact details. Replace with verified organizational
        contact information before publishing.
      </PlaceholderNotice>

      <Card>
        <CardHeader title="Contact details" />

        <CardBody className="space-y-4">
          <FormGrid>
            <Input
              label="Contact email"
              type="email"
              value={contact.email}
              onChange={(e) => setField("email", e.target.value)}
            />

            <Input
              label="Phone"
              value={contact.phone}
              onChange={(e) => setField("phone", e.target.value)}
            />
          </FormGrid>

          <FormGrid>
            <Input
              label="Alternate phone"
              value={contact.alternatePhone}
              onChange={(e) => setField("alternatePhone", e.target.value)}
            />

            <Input
              label="WhatsApp"
              value={contact.whatsapp}
              onChange={(e) => setField("whatsapp", e.target.value)}
            />
          </FormGrid>

          <Textarea
            label="Address"
            rows={3}
            value={contact.address}
            onChange={(e) => setField("address", e.target.value)}
          />

          <FormGrid>
            <Input
              label="City"
              value={contact.city}
              onChange={(e) => setField("city", e.target.value)}
            />

            <Input
              label="State"
              value={contact.state}
              onChange={(e) => setField("state", e.target.value)}
            />
          </FormGrid>

          <FormGrid>
            <Input
              label="Country"
              value={contact.country}
              onChange={(e) => setField("country", e.target.value)}
            />

            <Input
              label="Postal code"
              value={contact.postalCode}
              onChange={(e) => setField("postalCode", e.target.value)}
            />
          </FormGrid>

          <Input
            label="Map URL"
            placeholder="https://maps.google.com/..."
            value={contact.mapUrl}
            onChange={(e) => setField("mapUrl", e.target.value)}
          />

          <Input
            label="Office hours"
            placeholder="e.g. Monday - Saturday, 10:00 AM - 6:00 PM"
            value={contact.officeHours}
            onChange={(e) => setField("officeHours", e.target.value)}
          />

          <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
            <input
              type="checkbox"
              checked={Boolean(contact.contactFormEnabled)}
              onChange={(e) => setField("contactFormEnabled", e.target.checked)}
              className="h-4 w-4"
            />

            <span className="text-sm font-medium text-gray-800">
              Enable contact form
            </span>
          </label>
        </CardBody>

        <CardFooter>
          <Button icon={Save} loading={saving} onClick={saveContact}>
            Save changes
          </Button>
        </CardFooter>
      </Card>
    </>
  );
}

export default ContactInfo;
