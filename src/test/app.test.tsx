import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('ParkSmart UI integration', () => {
  it('renders the Landing Page hero heading and primary CTAs', () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: /Smart Parking\.\s*Smarter Cities\./i })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Find Parking/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Get Started/i }).length).toBeGreaterThan(0);
  });

  it('redirects unauthenticated users from protected dashboard to login and supports Demo Driver sign-in', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/dashboard');
    render(<App />);

    expect(await screen.findByText(/Welcome Back/i)).toBeInTheDocument();

    const demoDriverBtn = screen.getByRole('button', { name: /Demo Driver/i });
    await user.click(demoDriverBtn);

    expect(await screen.findByText(/Welcome back, Aarav/i)).toBeInTheDocument();
  });

  it('renders Parking Lot Management with 6 initial slots and selects an available slot', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/parking');
    render(<App />);

    expect(await screen.findByText('Interactive Parking Deck')).toBeInTheDocument();
    const p2Button = screen.getByRole('button', { name: /P2/i });
    await user.click(p2Button);

    expect(screen.getByRole('button', { name: /Proceed to Book Slot/i })).toBeEnabled();
  });

  it('completes end-to-end booking creation with automatic pricing and cancellation in My Bookings', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);

    await user.click(await screen.findByRole('button', { name: /Demo Driver/i }));
    await screen.findByText(/Welcome back, Aarav/i);

    // Navigate to Book a Slot
    await user.click(screen.getAllByRole('link', { name: /Book a Slot/i })[0]);
    expect(await screen.findByText('Reserve Parking Slot')).toBeInTheDocument();

    // Default 2 hours at ₹30/hr => ₹60 on confirm button
    const confirmBtn = screen.getByRole('button', { name: /Confirm Booking \(₹60\)/i });
    await user.click(confirmBtn);

    expect(await screen.findByText(/Spot Reserved Successfully!/i)).toBeInTheDocument();

    // View My Bookings and verify the newly created booking can be cancelled
    await user.click(screen.getByRole('link', { name: /View My Bookings/i }));
    expect(await screen.findByRole('heading', { name: 'My Bookings' })).toBeInTheDocument();

    const cancelButtons = await screen.findAllByRole('button', { name: /^Cancel$/i });
    expect(cancelButtons.length).toBeGreaterThan(0);
    await user.click(cancelButtons[0]);

    expect(await screen.findByText(/Booking Cancelled/i)).toBeInTheDocument();
  });

  it('allows Demo Admin sign-in and renders Administrator Console', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);

    const demoAdminBtn = await screen.findByRole('button', { name: /Demo Admin/i });
    await user.click(demoAdminBtn);

    expect(await screen.findByText(/Administrator Console/i)).toBeInTheDocument();
    expect(screen.getByText(/Total Parking Slots/i)).toBeInTheDocument();
  });
});
