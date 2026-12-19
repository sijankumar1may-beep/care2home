"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/Cardnew";
import {
  Car,
  CarFront,
  CheckCircle,
  Info,
  MapPin,
  Loader2,
  Navigation,
  Sparkles,
  Shield,
  Users,
  CarTaxiFront,
  IndianRupee,
  CircleCheck,
  Star
} from "lucide-react";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";
import { DatePicker, TimePicker, isPastDateTime } from "@/components/DateTimePickers";
import { JourneyPriceBreakdown } from "@/components/JourneyPriceBreakdown";
import {
  CAB_TYPES,
  DEFAULT_CAB_TYPE,
  firstTimeUserDiscountAmount,
  getCabTypeLabel,
  type CabType,
  type VehicleType,
  type Care2homeServiceType,
  type ReceivingDateAndTime
} from "@/lib/pricing-config";
import { calculateJourneyPricing, formatIndianCurrency } from "@/lib/pricing";
import { saveJourneyPricingHandoff } from "@/lib/booking";
import type { JourneyPricingResult } from "@/types/pricing";
import { useEffect } from "react";
const features = [
  "Verified Care Companion",
  "Live Journey Tracking",
  "Help with Luggage & Stairs",
  "Till Home Safety Promise",
  "Real-time Updates to Family",
  "24/7 Emergency Support",
];

const vehicleOptions: {
  type: VehicleType;
  label: string;
  description: string;
  icon: typeof Car;
}[] = [
    {
      type: "car",
      label: "Car",
      description: "Comfortable car for longer journeys",
      icon: Car,
    },
    {
      type: "auto",
      label: "Auto",
      description: "Auto-rickshaw for shorter city trips",
      icon: CarFront,
    },
  ];

const care2homeServiceOptions: {
  type: Care2homeServiceType;
  label: string;
  description: string;
  icon: typeof Car;
  badge: { label: string, icon: typeof Car, style: string }
}[] = [
    {
      type: "care2homeCompanion",
      label: "Care2Home Companion Only",
      description: "Personal assistance and luggage handling. You arrange the cab separately.",
      icon: Users,
      badge: { label: "Economical", icon: IndianRupee, style: "bg-green-50 text-green-700" },
    },
    {
      type: "care2homeCompanionWithAppBasedCar",
      label: "Companion with App-Based Cab",
      description: "Your companion travels with you in an Ola, Uber or Rapido cab.",
      icon: CarTaxiFront,
      badge: { label: "Standard", icon: CircleCheck, style: "bg-blue-50 text-blue-700" }
    },
    {
      type: "care2homeCompanionWithCare2homecar",
      label: "Companion with Care2Home Car",
      description: "Care2Home arranges a dedicated car with care companion for a comfortable journey.",
      icon: CarFront,
      badge: { label: "Premium", icon: Star, style: "bg-amber-50 text-amber-700" },
    }
  ];

const cabTypeOptions: {
  type: CabType;
  label: string;
  description: string;
}[] = CAB_TYPES.map((type) => ({
  type,
  label: getCabTypeLabel(type),
  description:
    type === "4_seater"
      ? "Standard sedan for small groups and upto 2 luggage"
      : type === "7_seater"
        ? "SUV / MPV for families and upto 4 luggage"
        : "Tempo traveller for larger groups and upto 6 luggage",
}));

export default function PricingModel() {
  const [originAddress, setOriginAddress] = useState("");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [originPlaceTypes, setOriginPlaceTypes] = useState<string[]>([]);
  const [destinationPlaceTypes, setDestinationPlaceTypes] = useState<string[]>([]);
  const [vehicleType, setVehicleType] = useState<VehicleType>("car");
  const [care2homeSelectedServiceType, setCare2homeSelectedServiceType] = useState<Care2homeServiceType>("care2homeCompanion");
  const [isCare2homeSelectedServiceTypeNeedCab, setIsCare2homeSelectedServiceTypeNeedCab] = useState<boolean>(false);
  const [cabType, setCabType] = useState<CabType>(DEFAULT_CAB_TYPE);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [pricedRouteKey, setPricedRouteKey] = useState("");
  const [pricing, setPricing] = useState<JourneyPricingResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isLoadingOrigin, setIsLoadingOrigin] = useState(false);
  const [distanceError, setDistanceError] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");

  useEffect(() => {
    if (pickupDate && pickupTime && isPastDateTime(pickupDate, pickupTime)) {
      setPickupTime("");
    }
    
  }, [pickupDate, pickupTime]);
  const buildRouteKey = (origin: string, destination: string) =>
    `${origin.trim()}→${destination.trim()}`;

  const priceFromDistance = (
    km: number,
    nextVehicleType: VehicleType = vehicleType,
    nextCabType: CabType = cabType,
    care2homeServiceType: Care2homeServiceType = care2homeSelectedServiceType,
    pickupDateValue: string= pickupDate,
    pickupTimeValue: string=pickupTime,
  ) => {
    const result = calculateJourneyPricing({
      distanceKm: km,
      vehicleType: nextVehicleType,
      ...(nextVehicleType === "car" ? { cabType: nextCabType } : {}),
      originAddress: originAddress.trim(),
      destinationAddress: destinationAddress.trim(),
      originPlaceTypes,
      destinationPlaceTypes,
      care2homeServiceType,
      ReceivingDateAndTime: {
        ReceivingDate: pickupDateValue,
        ReceivingTime: pickupTimeValue,
      },
    });

    if (!result) {
      setPricing(null);
      setDistanceError("Unable to calculate journey price for the provided distance");
      return;
    }

    setDistanceError("");
    setPricing(result);
  };

  const getCurrentAddress = async () => {
    setIsLoadingOrigin(true);
    setDistanceError("");

    if (!navigator.geolocation) {
      setDistanceError("Geolocation is not supported by your browser");
      setIsLoadingOrigin(false);
      return;
    }

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const { latitude, longitude } = position.coords;

      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
        {
          headers: {
            "User-Agent": "Care2Home/1.0",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch address");
      }

      const data = await response.json();
      const address =
        data.display_name ||
        `${data.address?.road || ""} ${data.address?.house_number || ""}, ${data.address?.suburb || data.address?.neighbourhood || ""}, ${data.address?.city || data.address?.town || ""}, ${data.address?.state || ""} ${data.address?.postcode || ""}`.trim();

      if (address) {
        setOriginAddress(address);
        setOriginPlaceTypes([]);
        setDistanceKm(null);
        setPricedRouteKey("");
        setPricing(null);
      } else {
        setDistanceError("Could not determine address from location");
      }
    } catch (err: unknown) {
      const geoError = err as { code?: number; message?: string };
      if (geoError.code === 1) {
        setDistanceError("Location access denied. Please enable location permissions.");
      } else if (geoError.code === 2) {
        setDistanceError("Location unavailable. Please try again.");
      } else if (geoError.code === 3) {
        setDistanceError("Location request timed out. Please try again.");
      } else {
        setDistanceError(geoError.message || "Failed to get current address.");
      }
    } finally {
      setIsLoadingOrigin(false);
    }
  };

  const calculateJourneyPrice = async () => {
    setDistanceError("");

    const origin = originAddress.trim();
    const destination = destinationAddress.trim();

    if (!origin) {
      setDistanceError("Please enter a pickup address");
      return;
    }
    if (!destination) {
      setDistanceError("Please enter a destination address");
      return;
    }
    if (!pickupDate) {
      setDistanceError("Please select a pickup date");
      return;
    }
    if (!pickupTime) {
      setDistanceError("Please select a pickup time");
      return;
    }

    const routeKey = buildRouteKey(origin, destination);

    // Reuse cached distance for the same route — only fare math runs in the browser
    if (distanceKm !== null && pricedRouteKey === routeKey) {
      priceFromDistance(distanceKm);
      return;
    }

    setIsCalculating(true);
    setPricing(null);

    try {
      const response = await fetch("/api/compute-routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originAddress: origin,
          destinationAddress: destination,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to calculate journey distance");
      }

      const km = data.distanceKm as number;
      if (!Number.isFinite(km) || km <= 0) {
        throw new Error("Unable to calculate journey distance for these addresses");
      }

      setDistanceKm(km);
      setPricedRouteKey(routeKey);
      priceFromDistance(km);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to calculate journey price";
      setDistanceKm(null);
      setPricedRouteKey("");
      setPricing(null);
      setDistanceError(message);
    } finally {
      setIsCalculating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {/* Hero */}
        <div className="text-center mb-10">
          <div className="inline-block bg-gradient-to-r from-blue-600 to-green-600 text-white px-5 py-2 rounded-full mb-5 transform -rotate-1 shadow-lg">
            <span className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              {formatIndianCurrency(firstTimeUserDiscountAmount)} OFF — First Booking
            </span>
          </div>

          <p className="text-gray-700 text-lg font-medium mb-3 max-w-2xl mx-auto">
            Most families book us when they can&apos;t leave office or live in another
            city — and don&apos;t want to take risks with their parents.
          </p>
          <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4">
            Simple,{" "}
            <span className="text-blue-700">Transparent</span> Pricing
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg">
            Enter your pickup and destination to see your journey price — with{" "}
            <span className="font-semibold text-green-700">
              {formatIndianCurrency(firstTimeUserDiscountAmount)} off
            </span>{" "}
            for first-time users.
          </p>
        </div>

        {/* Calculator Form */}
        <Card className="max-w-3xl mx-auto mb-8 rounded-2xl shadow-xl border-0 border-t-4 border-t-blue-600 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-green-600 px-6 py-5">
            <div className="flex items-center gap-3 text-white">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <Navigation className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-bold">
                  Calculate Your Journey Price
                </h2>
                <p className="text-blue-100 text-sm">
                  Distance-based pricing with no hidden charges
                </p>
              </div>
            </div>
          </div>

          <CardContent className="p-6 md:p-8">
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 mb-6 flex items-start gap-3">
              <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-900">
                <span className="font-semibold">Special offer:</span> Get{" "}
                <span className="font-bold text-blue-700">
                  {formatIndianCurrency(firstTimeUserDiscountAmount)} discount
                </span>{" "}
                on your first booking. Safe travel for your parents, peace of mind
                for you.
              </p>
            </div>

            <div className="space-y-6">
              <div className="space-y-4">
                <AddressAutocomplete
                  label="Pickup Address (Origin)"
                  address={originAddress}
                  onAddressChange={(address) => {
                    setOriginAddress(address);
                    setOriginPlaceTypes([]);
                    setDistanceKm(null);
                    setPricedRouteKey("");
                    setPricing(null);
                  }}
                  onAddressSelect={(suggestion) => {
                    setOriginPlaceTypes(suggestion.placeTypes ?? []);
                    setDistanceKm(null);
                    setPricedRouteKey("");
                    setPricing(null);
                  }}
                  addressPlaceholder="e.g. IGI Airport Terminal 3, New Delhi"
                  headerAction={
                    <button
                      type="button"
                      onClick={getCurrentAddress}
                      disabled={isLoadingOrigin}
                      className="flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      {isLoadingOrigin ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Getting location...</span>
                        </>
                      ) : (
                        <>
                          <MapPin className="w-4 h-4" />
                          <span>Use Current Location</span>
                        </>
                      )}
                    </button>
                  }
                />

                <AddressAutocomplete
                  label="Destination Address (Home)"
                  address={destinationAddress}
                  onAddressChange={(address) => {
                    setDestinationAddress(address);
                    setDestinationPlaceTypes([]);
                    setDistanceKm(null);
                    setPricedRouteKey("");
                    setPricing(null);
                  }}
                  onAddressSelect={(suggestion) => {
                    setDestinationPlaceTypes(suggestion.placeTypes ?? []);
                    setDistanceKm(null);
                    setPricedRouteKey("");
                    setPricing(null);
                  }}
                  addressPlaceholder="e.g. Sector 62, Noida, Uttar Pradesh"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-3">
                  Receiving Date & Time
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <DatePicker
                    label="Receiving Date"
                    value={pickupDate}
                    onChange={(date) => setPickupDate(date)}
                  />
                  <TimePicker
                    label="Receiving Time"
                    value={pickupTime}
                    date={pickupDate}
                    onChange={(time) => setPickupTime(time)}
                  />
                </div>
                {(pickupTime >= "22:59" || pickupTime < "08:31") && (
                  <p className="mt-2 text-sm text-amber-800">
                    A Night service fee applies when the receiving time falls between 11:00 PM and 8:30 AM IST..
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-3">
                  Select Care2Home Service Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {care2homeServiceOptions.map((option) => {
                    const Icon = option.icon;
                    const isSelected = care2homeSelectedServiceType === option.type;
                    const BadgeIcon=option.badge.icon

                    return (
                      <button
                        key={option.type}
                        type="button"
                        onClick={() => {

                          setCare2homeSelectedServiceType(option.type);
                          if (option.type === "care2homeCompanionWithCare2homecar" || option.type === "care2homeCompanionWithAppBasedCar") {
                            setIsCare2homeSelectedServiceTypeNeedCab(true)
                          } else {
                            setIsCare2homeSelectedServiceTypeNeedCab(false)
                          }

                          if (distanceKm !== null) {
                            priceFromDistance(distanceKm, undefined, undefined, option.type, pickupDate, pickupTime);
                          } else {
                            setPricing(null);
                          }
                        }}
                        className={`rounded-xl border-2 p-4 text-left transition-all ${isSelected
                            ? "border-blue-600 bg-blue-50 shadow-md ring-2 ring-blue-100"
                            : "border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm"
                          }`}
                      >
                        <div className="">
                          <div
                            className={`flex items-center justify-between mb-2`}
                          >
                            <div  className={`w-10 h-10 rounded-lg flex items-center justify-center ${isSelected ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"
                              }`}><Icon className="w-5 h-5" /></div>
                            <div className={`h-10 rounded-lg flex items-center justify-center  ${isSelected ? option.badge.style : "bg-gray-100 text-gray-600"
                              }`}><BadgeIcon className="w-5 h-5 mr-1" /><span>{option.badge.label}</span></div>

                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{option.label}</p>
                            <p className="text-sm text-gray-600 mt-0.5">
                              {option.description}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                {isCare2homeSelectedServiceTypeNeedCab && <><label className="block text-sm font-semibold text-gray-800 mb-3">
                  Vehicle Type
                </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {vehicleOptions.map((option) => {
                      const Icon = option.icon;
                      const isSelected = vehicleType === option.type;

                      return (
                        <button
                          key={option.type}
                          type="button"
                          onClick={() => {

                            setVehicleType(option.type);
                            const nextCabType =
                              option.type === "car" ? DEFAULT_CAB_TYPE : cabType;


                            if (option.type === "car") {
                              setCabType(DEFAULT_CAB_TYPE);
                            }
                            if (distanceKm !== null) {
                              priceFromDistance(distanceKm, option.type, nextCabType);
                            } else {
                              setPricing(null);
                            }
                          }}
                          className={`rounded-xl border-2 p-4 text-left transition-all ${isSelected
                              ? "border-blue-600 bg-blue-50 shadow-md ring-2 ring-blue-100"
                              : "border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm"
                            }`}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isSelected ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"
                                }`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="font-bold text-gray-900">{option.label}</p>
                              <p className="text-sm text-gray-600 mt-0.5">
                                {option.description}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div></>}
              </div>

              {vehicleType === "car" && isCare2homeSelectedServiceTypeNeedCab && (
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-3">
                    Cab Type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {cabTypeOptions.map((option) => {
                      const isSelected = cabType === option.type;

                      return (
                        <button
                          key={option.type}
                          type="button"

                          onClick={() => {
                            setCabType(option.type);
                            if (distanceKm !== null) {
                              priceFromDistance(distanceKm, vehicleType, option.type);
                            } else {
                              setPricing(null);
                            }
                          }}
                          className={`rounded-xl border-2 p-4 text-left transition-all ${isSelected
                              ? "border-blue-600 bg-blue-50 shadow-md ring-2 ring-blue-100"
                              : "border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm"
                            }`}
                        >
                          <p className="font-bold text-gray-900">{option.label}</p>
                          <p className="text-sm text-gray-600 mt-0.5">
                            {option.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={calculateJourneyPrice}
                disabled={isCalculating}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3.5 rounded-xl text-lg font-bold hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
              >
                {isCalculating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Calculating...
                  </>
                ) : (
                  <>
                    <Navigation className="w-5 h-5" />
                    Calculate Price
                  </>
                )}
              </button>

              {distanceError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3">
                  <p className="text-sm text-red-700 text-center">{distanceError}</p>
                </div>
              )}

              {pricing && (
                <JourneyPriceBreakdown
                  pricing={pricing}
                  showCta
                  bookHref="/book-service"
                  showDiscountControls={(pickupTime>"10:00" && pickupTime<"19:00")}
                  onCtaClick={(effectivePricing) => {
                    saveJourneyPricingHandoff({
                      distanceKm: effectivePricing.distanceKm,
                      vehicleType: effectivePricing.vehicleType,
                      ...(effectivePricing.cabType
                        ? { cabType: effectivePricing.cabType }
                        : {}),
                      discountAmount: effectivePricing.discountAmount,
                      origin: originAddress.trim(),
                      destination: destinationAddress.trim(),
                      care2homeServiceType: effectivePricing.care2homeServiceType,
                      pickupDate:pickupDate,
                      pickupTime:pickupTime
                
                    });
                  }}
                />
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-sm text-gray-600 text-center mb-10 max-w-2xl mx-auto">
          You&apos;re booking an assisted journey with a dedicated Care Companion — not
          just a vehicle. No surge pricing, no hidden charges.
        </p>

        {/* What's Included */}
        <Card className="rounded-2xl shadow-xl bg-gradient-to-br from-blue-50 to-green-50 border border-blue-100">
          <CardContent className="p-8">
            <div className="flex items-start gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
                <Info className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  What&apos;s Included in Every Journey
                </h3>
                <p className="text-gray-600 text-sm">
                  Every Care2Home journey includes comprehensive care and safety
                  features, regardless of distance.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 bg-white/70 rounded-lg px-4 py-3 border border-white"
                >
                  <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
                  <span className="text-gray-700 font-medium">{feature}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 text-center">
          <p className="text-gray-600">
            Transportation based on distance plus a fixed Care Companion service fee.
            No surge pricing, no hidden charges.
          </p>
        </div>
      </div>
    </div>
  );
}
