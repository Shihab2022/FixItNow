/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { toastTypes } from "@/app/constant";
import { showToast } from "@/components/toast/toast";
import { updateBookingStatus, getTechnicianBookings } from "@/service/technician";
import { useState, Fragment, useEffect } from "react";
import TranslateButton from "@/components/ai/TranslateButton";
import {
  FiCheck,
  FiX,
  FiCheckCircle,
  FiCalendar,
  FiSearch,
  FiClock,
  FiUser,
  FiRefreshCw,
  FiMapPin,
  FiChevronDown,
  FiChevronUp,
  FiPhone,
  FiPlay,
  FiAlertTriangle,
  FiXCircle,
} from "react-icons/fi";

export type BookingStatus =
  | "REQUESTED"
  | "ACCEPTED"
  | "DECLINED"
  | "PAID"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface Service {
  id: string;
  title: string;
  price: number;
  description: string;
  location: string;
  status: boolean;
}

export interface Booking {
  id: string;
  status: BookingStatus;
  scheduledDate: string;
  scheduledTime?: string;
  totalPrice: number;
  customerAddress?: string;
  notes?: string;
  paymentStatus: "PENDING" | "COMPLETED";
  cancellationReason?: string;
  customerId: string;
  technicianId?: string;
  serviceId: string;
  createdAt: string;
  updatedAt?: string;
  customer?: Customer;
  service?: Service;
}

export default function BookingsPage({ bookingsData }: any) {
  // Always show the newest bookings first (defensive sort — the API already
  // returns them sorted by createdAt desc).
  const [bookings, setBookings] = useState<Booking[]>(
    [...(bookingsData || [])].sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
    ),
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [declineBookingId, setDeclineBookingId] = useState<string | null>(null);

  // Cancellation (both customer & technician can cancel up to 2 hours before)
  const [cancelBookingId, setCancelBookingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const updateStatus = async (
    id: string,
    newStatus: BookingStatus,
    extra: { cancellationReason?: string } = {},
  ) => {
    const res = await updateBookingStatus({ id, status: newStatus, ...extra });
    if (res?.data?.success) {
      showToast(toastTypes.SUCCESS, `Booking status updated to ${newStatus}`);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                status: newStatus,
                cancellationReason:
                  extra.cancellationReason ?? b.cancellationReason,
              }
            : b,
        ),
      );
    } else {
      // Surface server-side validation errors (e.g. payment not completed,
      // cancellation window) so the technician knows why the action failed
      showToast(
        toastTypes.FAILED,
        res?.message || `Failed to update booking status to ${newStatus}`,
      );
    }
  };

  const handleConfirmDecline = () => {
    if (declineBookingId) {
      updateStatus(declineBookingId, "CANCELLED");
      setDeclineBookingId(null);
    }
  };

  const handleConfirmCancel = () => {
    if (!cancelBookingId) return;
    updateStatus(cancelBookingId, "CANCELLED", {
      cancellationReason:
        cancelReason.trim() ||
        "Cancelled by technician via dashboard.",
    });
    setCancelBookingId(null);
    setCancelReason("");
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  // Manually refresh the bookings list (fetches fresh data from the server,
  // ensuring payment-status / status changes made by the customer are visible).
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshBookings = async () => {
    setIsRefreshing(true);
    try {
      const res = await getTechnicianBookings({});
      if (res?.data?.success) {
        const sorted = (res.data.data || []).sort(
          (a: any, b: any) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        );
        setBookings(sorted);
      }
    } catch (err) {
      console.error("Failed to refresh bookings:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Auto-refresh every 60 s so the technician immediately sees payment status
  // changes (e.g. after the customer pays, the "Complete Job" button becomes
  // enabled without requiring a manual page reload).
  useEffect(() => {
    const interval = setInterval(refreshBookings, 60000);
    return () => clearInterval(interval);
  }, []);

  const filteredBookings = bookings.filter((b) => {
    const term = searchTerm.toLowerCase();
    return (
      b.id.toLowerCase().includes(term) ||
      b.customer?.name.toLowerCase().includes(term) ||
      b.customer?.email.toLowerCase().includes(term) ||
      b.service?.title.toLowerCase().includes(term) ||
      b.customerAddress?.toLowerCase().includes(term)
    );
  });

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case "REQUESTED":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "ACCEPTED":
      case "PAID":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "IN_PROGRESS":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "COMPLETED":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "DECLINED":
      case "CANCELLED":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Booking Management
          </h1>
          <p className="text-sm text-slate-500">
            Review service requests, manage job statuses, and monitor scheduling
            details.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={refreshBookings}
            disabled={isRefreshing}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-xl transition-all shadow-2xs cursor-pointer"
            title="Refresh Bookings"
          >
            <FiRefreshCw
              className={`text-sm ${isRefreshing ? "animate-spin" : ""}`}
            />
          </button>
                    <div className="relative w-full sm:w-80">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
            type="text"
            placeholder="Search ID, customer, location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Reference & Service</th>
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5">Work Location</th>
                <th className="px-6 py-3.5">Schedule</th>
                <th className="px-6 py-3.5">Amount & Payment</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredBookings.map((booking) => {
                const date = new Date(booking.scheduledDate);
                const isExpanded = expandedId === booking.id;
                const locationAddress =
                  booking.customerAddress ||
                  booking.customer?.address ||
                  "Address unavailable";

                return (
                  <Fragment key={booking.id}>
                  <tr
                    className="group hover:bg-slate-50/50 transition-colors"
                  >
                    {/* Reference & Service */}
                    <td className="px-6 py-4 align-top">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleExpand(booking.id)}
                          className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
                          aria-label="Toggle details"
                        >
                          {isExpanded ? (
                            <FiChevronUp className="w-4 h-4" />
                          ) : (
                            <FiChevronDown className="w-4 h-4" />
                          )}
                        </button>
                        <div>
                          <span className="font-mono text-xs font-semibold text-slate-900 block">
                            #{booking.id.slice(0, 8)}
                          </span>
                          <span className="text-xs font-medium text-slate-700 block mt-0.5">
                            {booking.service?.title || "Custom Service"}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Customer Info */}
                    <td className="px-6 py-4 align-top">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-900">
                          <FiUser className="text-slate-400 shrink-0" />
                          {booking.customer?.name || "N/A"}
                        </div>
                        {booking.customer?.phone && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <FiPhone className="text-slate-400 shrink-0" />
                            {booking.customer.phone}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Work Location */}
                    <td className="px-6 py-4 align-top max-w-xs">
                      <div className="flex items-start gap-1.5 text-xs text-slate-700">
                        <FiMapPin className="text-slate-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2" title={locationAddress}>
                          {locationAddress}
                        </span>
                      </div>
                    </td>

                    {/* Schedule */}
                    <td className="px-6 py-4 align-top">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-900">
                          <FiCalendar className="text-slate-400 shrink-0" />
                          {date.toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </div>
                        {booking.scheduledTime && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <FiClock className="text-slate-400 shrink-0" />
                            {booking.scheduledTime}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Amount & Payment Status */}
                    <td className="px-6 py-4 align-top">
                      <div>
                        <span className="font-semibold text-slate-900 block">
                          ${booking.totalPrice}
                        </span>
                        <span
                          className={`inline-block text-[10px] font-semibold uppercase mt-0.5 ${
                            booking.paymentStatus === "COMPLETED"
                              ? "text-emerald-600"
                              : "text-amber-600"
                          }`}
                        >
                          Payment: {booking.paymentStatus}
                        </span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="px-6 py-4 align-top">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusBadge(
                          booking.status,
                        )}`}
                      >
                        {booking.status}
                      </span>
                    </td>

                    {/* Lifecycle Action Buttons */}
                    <td className="px-6 py-4 align-top text-right">
                      {booking.status === "REQUESTED" && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => updateStatus(booking.id, "ACCEPTED")}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors shadow-sm"
                          >
                            <FiCheck className="w-3.5 h-3.5" /> Accept
                          </button>
                          <button
                            onClick={() => setDeclineBookingId(booking.id)}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <FiX className="w-3.5 h-3.5" /> Decline
                          </button>
                        </div>
                      )}

                      {(booking.status === "ACCEPTED" ||
                        booking.status === "PAID") && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() =>
                              updateStatus(booking.id, "IN_PROGRESS")
                            }
                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors shadow-sm"
                          >
                            <FiPlay className="w-3.5 h-3.5" /> Start Job
                          </button>
                          <button
                            onClick={() => setCancelBookingId(booking.id)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 hover:border-rose-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <FiX className="w-3.5 h-3.5" /> Cancel Booking
                          </button>
                        </div>
                      )}

                      {booking.status === "IN_PROGRESS" && (
                        <div className="flex flex-col items-end gap-1">
                          <button
                            onClick={() => updateStatus(booking.id, "COMPLETED")}
                            disabled={booking.paymentStatus !== "COMPLETED"}
                            title={
                              booking.paymentStatus !== "COMPLETED"
                                ? "The customer's payment must be completed before this job can be marked as completed"
                                : "Mark this job as completed"
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors shadow-sm ${
                              booking.paymentStatus !== "COMPLETED"
                                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                : "bg-purple-600 hover:bg-purple-500 text-white"
                            }`}
                          >
                            <FiCheckCircle className="w-3.5 h-3.5" /> Complete
                            Job
                          </button>
                          {booking.paymentStatus !== "COMPLETED" && (
                            <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                              Waiting for customer payment
                            </span>
                          )}
                        </div>
                      )}

                      {booking.status === "COMPLETED" && (
                        <span className="text-xs font-medium text-purple-700 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
                          Finished
                        </span>
                      )}

                      {booking.status === "DECLINED" && (
                        <span className="text-xs font-medium text-rose-700 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
                          Declined
                        </span>
                      )}

                      {booking.status === "CANCELLED" && (
                        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                          Cancelled
                        </span>
                      )}
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr className="bg-slate-50/60">
                      <td colSpan={7} className="px-6 py-4">
                        <div className="space-y-2 text-xs text-slate-600">
                          <p className="font-semibold text-slate-800">
                            Customer Notes &amp; Instructions
                          </p>
                          {booking.notes ? (
                            <>
                              <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700">
                                {booking.notes}
                              </p>
                              <TranslateButton
                                text={booking.notes}
                                context="note"
                              />
                            </>
                          ) : (
                            <p className="italic text-slate-400">
                              No extra notes provided by customer.
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal for Decline Action */}
      {declineBookingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-rose-100 text-rose-600 rounded-full shrink-0">
                <FiAlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Decline Service Booking?
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Are you sure you want to decline this booking (Ref: #
                  {declineBookingId.slice(0, 8)})? This action will notify the
                  customer.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={() => setDeclineBookingId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDecline}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors shadow-sm"
              >
                Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Cancelling an Accepted/Paid Booking */}
      {cancelBookingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-rose-100 text-rose-600 rounded-full shrink-0">
                <FiXCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Cancel This Booking?
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Are you sure you want to cancel booking (Ref: #
                  {cancelBookingId.slice(0, 8)})? You can only cancel at least{" "}
                  <strong>2 hours before</strong> the scheduled start time —
                  otherwise the system will reject it. The customer will be
                  notified.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Cancellation Reason (optional)
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={2}
                placeholder="e.g. Emergency, equipment unavailable..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-300 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  setCancelBookingId(null);
                  setCancelReason("");
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Keep Booking
              </button>
              <button
                onClick={handleConfirmCancel}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors shadow-sm"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
