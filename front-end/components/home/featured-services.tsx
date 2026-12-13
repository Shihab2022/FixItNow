/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { getAllServicesApi } from "@/service/publicApi";
import { Star, MapPin, Wrench, ArrowRight } from "lucide-react";
import Link from "next/link";
import { FaArrowRight } from "react-icons/fa6";

const getServiceImageUrl = (id: string) => {
  const hash = id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const imageIndex = (hash % 6) + 1;
  const sampleImages = [
    "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?q=80&w=600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1505798577917-a65157d3320a?q=80&w=600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?q=80&w=600&auto=format&fit=crop",
  ];
  return sampleImages[imageIndex - 1];
};

export interface BackendService {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  status: boolean;
  technicianId: string;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  category: {
    id: string;
    name: string;
  };
  technician: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  _count: {
    bookings: number;
  };
  rating?: number;
  imageUrl?: string;
}

export function FeaturedServices() {
  const [services, setServices] = useState<BackendService[]>([]);
  const [loading, setLoading] = useState(true);

  const getAllServices = async () => {
    try {
      setLoading(true);
      const res = await getAllServicesApi();
      if (res?.data?.success) {
        setServices(res.data.data.data);
      }
    } catch (err) {
      console.error("Error fetching services:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getAllServices();
  }, []);

  return (
    <section id="services" className="relative z-10 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-cyan-400">
              Most Booked
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Featured Services
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Transparent upfront pricing from vetted professionals near you.
            </p>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-cyan-500/40 dark:hover:text-cyan-400"
          >
            Explore Marketplace <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading && services.length === 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-88 animate-pulse rounded-3xl border border-slate-200/80 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="h-44 w-full rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
                <div className="mt-4 h-4 w-2/3 rounded bg-slate-200/70 dark:bg-slate-800" />
                <div className="mt-2 h-3 w-full rounded bg-slate-200/60 dark:bg-slate-800/80" />
                <div className="mt-6 h-9 w-full rounded-xl bg-slate-200/70 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : services.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.slice(0, 4).map((service) => {
              const imageUrl =
                service.imageUrl || getServiceImageUrl(service.id);
              const rating = service.rating ?? 4.9;
              const bookingCount = service._count?.bookings ?? 0;

              return (
                <div
                  key={service.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-xs backdrop-blur-md transition-all hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/10 dark:border-slate-800/90 dark:bg-slate-900/80 dark:hover:border-cyan-500/50 dark:hover:shadow-cyan-950/40"
                >
                  <div>
                    <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
                      <Image
                        src={imageUrl}
                        alt={service.title}
                        fill
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-slate-950/40 via-transparent to-transparent" />
                      <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-slate-800 shadow-xs backdrop-blur-md dark:bg-slate-900/90 dark:text-slate-100">
                        {service.category?.name || "Service"}
                      </span>
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-amber-300 backdrop-blur-md">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {rating}
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium">
                          {bookingCount} bookings
                        </span>
                        {service.location && (
                          <span className="flex items-center gap-1 truncate font-medium">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-500 dark:text-cyan-400" />
                            <span className="truncate">{service.location}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 line-clamp-1 text-lg font-bold text-slate-900 dark:text-white">
                        {service.title}
                      </h3>

                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {service.description}
                      </p>

                      {service.technician?.name && (
                        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                          <Wrench className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                          <span>by {service.technician.name}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div>
                      <span className="block text-[11px] font-medium text-slate-400">
                        Starting at
                      </span>
                      <span className="text-lg font-extrabold text-blue-600 dark:text-cyan-400">
                        ${service.price}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/technicians/${service.technicianId}`}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Profile
                      </Link>
                      <Link
                        href={`/booking/${service.id}`}
                        className="rounded-xl bg-linear-to-r from-blue-600 to-cyan-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95"
                      >
                        Book
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white/60 p-10 text-center dark:border-slate-800 dark:bg-slate-900/50">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              No featured services loaded right now. Explore all services in the
              marketplace.
            </p>
            <Link
              href="/services"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
            >
              Browse Services <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {services.length > 8 && (
        <div className="mt-10 text-center">
          <Link
            href="/services"
            className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-cyan-500/30 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/50"
          >
            Show All Services ({services.length})
            <FaArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </section>
  );
}
