import { Link } from 'react-router-dom';
import { MapPin, Mail, Phone } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-[#172532] border-t border-[#2A4050] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="ParkSmart" className="w-9 h-9" />
              <span className="font-display font-bold text-xl text-white">
                Park<span className="text-[#A8ED65]">Smart</span>
              </span>
            </Link>
            <p className="text-sm text-[#AAB6C2] mt-4 max-w-md leading-relaxed">
              Smart Parking. Smarter Cities. ParkSmart delivers real-time parking bay
              visibility, conflict-free hourly reservations, and intelligent facility
              analytics for modern urban hubs.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-[#AAB6C2]">
              <li>
                <Link to="/parking" className="hover:text-[#A8ED65] transition-colors">
                  Live Parking Map
                </Link>
              </li>
              <li>
                <Link to="/booking" className="hover:text-[#A8ED65] transition-colors">
                  Reserve a Spot
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#A8ED65] transition-colors">
                  User Dashboard
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#A8ED65] transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Contact
            </h3>
            <ul className="space-y-2.5 text-sm text-[#AAB6C2]">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#54D6B5] shrink-0" />
                <span>Smart Mobility Hub, Sector 18</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#54D6B5] shrink-0" />
                <span>support@parksmart.io</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#54D6B5] shrink-0" />
                <span>+91 1800-PARK-SMART</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#2A4050] mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#AAB6C2]">
          <p>&copy; {new Date().getFullYear()} ParkSmart — Smart Parking Management System.</p>
          <p>Hourly Flat Rate: ₹30/hr &bull; Real-Time Cloud Sync</p>
        </div>
      </div>
    </footer>
  );
}
