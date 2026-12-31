import { useEffect, useRef, useState } from "react";
import { Star, X } from "lucide-react";
import Button from "../ui/Button";

const AMENITIES = [
  "WiFi",
  "Charging Points",
  "AC",
  "Quiet Zone",
  "Snacks",
  "Parking",
  "Washroom",
  "Group Seating",
  "Smoking Zone",
];

const RATINGS = [
  { label: "Any", value: "All" },
  { label: "4+ Stars", value: "4" },
  { label: "3+ Stars", value: "3" },
  { label: "2+ Stars", value: "2" },
  { label: "1+ Stars", value: "1" },
];

const optionStyle =
  "relative inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-sm font-medium cursor-pointer select-none transition-colors " +
  "bg-white border-gray-200 text-gray-700 hover:bg-gray-50 " +
  "has-checked:bg-blue-600 has-checked:border-blue-600 has-checked:text-white " +
  "has-focus-visible:ring-2 has-focus-visible:ring-blue-500 has-focus-visible:ring-offset-2";

// Hidden visually but still usable by keyboard and screen readers. The "!" is
// needed because globals.css makes every input full width.
const hiddenInput = "sr-only w-px! p-0! border-0!";

// Choices are kept as a draft and only applied with "Show spots",
// so closing the popup leaves the current filters untouched.
export default function SpotFilterModal({ amenities, minRating, onApply, onClose }) {
  const dialogRef = useRef(null);
  const [draftAmenities, setDraftAmenities] = useState(amenities);
  const [draftRating, setDraftRating] = useState(minRating);

  // showModal() gives us Escape to close, focus handling and a backdrop for free.
  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
  }, []);

  const close = () => dialogRef.current.close();

  const toggleAmenity = (amenity) => {
    setDraftAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((item) => item !== amenity) : [...prev, amenity]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply({ amenities: draftAmenities, minRating: draftRating });
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="spot-filter-title"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && close()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white shadow-xl backdrop:bg-black/50"
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 id="spot-filter-title" className="text-xl font-semibold text-gray-900">
            Filter study spots
          </h2>
          <button
            type="button"
            aria-label="Close filters"
            onClick={close}
            className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-gray-900">Amenities</legend>
          <p className="text-sm text-gray-500 mt-1 mb-3">Spots must have everything you pick.</p>
          <div className="flex flex-wrap gap-2">
            {AMENITIES.map((amenity) => (
              <label key={amenity} className={optionStyle}>
                <input
                  type="checkbox"
                  className={hiddenInput}
                  checked={draftAmenities.includes(amenity)}
                  onChange={() => toggleAmenity(amenity)}
                />
                {amenity}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium text-gray-900 mb-3">Minimum rating</legend>
          <div className="flex flex-wrap gap-2">
            {RATINGS.map((rating) => (
              <label key={rating.value} className={optionStyle}>
                <input
                  type="radio"
                  name="minRating"
                  className={hiddenInput}
                  checked={draftRating === rating.value}
                  onChange={() => setDraftRating(rating.value)}
                />
                {rating.value !== "All" && <Star size={14} aria-hidden="true" />}
                {rating.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex gap-3">
          <Button type="submit" className="flex-1 h-11">
            Show spots
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="flex-1 h-11"
            onClick={() => {
              setDraftAmenities([]);
              setDraftRating("All");
            }}
          >
            Reset
          </Button>
        </div>
      </form>
    </dialog>
  );
}
