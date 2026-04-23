import React from 'react';
import { Phone } from 'lucide-react';

export default function EmergencyButton() {
  return (
    <a href="tel:108" title="Emergency: Call 108" className="emergency-fab">
      <Phone size={26} color="#fff" fill="#fff" />
    </a>
  );
}
