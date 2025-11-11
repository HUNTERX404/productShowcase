import { useState, useEffect, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import { ProductCard } from "./ProductCard";
import { DrawingCanvas } from "./DrawingCanvas";
import { ColorPicker } from "./ColorPicker";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "./ui/carousel";
import { Eraser, Users, Share2, ChevronLeft, ChevronRight } from "lucide-react";
import { products } from "../utils/products";
import { DrawingStroke } from "../types";
import { projectId, publicAnonKey } from "../utils/supabase/info";

export function ProductShowcase() {
  const [isPresenter, setIsPresenter] = useState(true);
  const [selectedColor, setSelectedColor] = useState("#ef4444");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [externalStrokes, setExternalStrokes] = useState<DrawingStroke[]>([]);
  const [shouldClear, setShouldClear] = useState(false);
  const [viewerCount, setViewerCount] = useState(1);
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const channelRef = useRef<any>(null);

  const supabase = createClient(
    `https://${projectId}.supabase.co`,
    publicAnonKey
  );

  useEffect(() => {
    // Join realtime channel
    const channel = supabase.channel("product-showcase", {
      config: {
        presence: {
          key: Math.random().toString(36).substring(7),
        },
      },
    });

    channelRef.current = channel;

    // Track presence
    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        setViewerCount(Object.keys(state).length);
      })
      .on("broadcast", { event: "draw" }, ({ payload }) => {
        setExternalStrokes((prev) => [...prev, payload]);
      })
      .on("broadcast", { event: "clear" }, () => {
        setShouldClear((prev) => !prev);
        setExternalStrokes([]);
      })
      .on("broadcast", { event: "slide-change" }, ({ payload }) => {
        if (!isPresenter && carouselApi) {
          carouselApi.scrollTo(payload.slideIndex);
        }
      })
      .on("broadcast", { event: "color-change" }, ({ payload }) => {
        if (!isPresenter) {
          setSelectedColor(payload.color);
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isPresenter, carouselApi]);

  // Listen to carousel slide changes
  useEffect(() => {
    if (!carouselApi) return;

    const onSelect = () => {
      const selectedIndex = carouselApi.selectedScrollSnap();
      handleSlideChange(selectedIndex);
    };

    carouselApi.on("select", onSelect);

    return () => {
      carouselApi.off("select", onSelect);
    };
  }, [carouselApi, isPresenter]);

  const handleDraw = (stroke: DrawingStroke) => {
    if (!isPresenter) return;

    channelRef.current?.send({
      type: "broadcast",
      event: "draw",
      payload: stroke,
    });
  };

  const handleClear = () => {
    if (!isPresenter) return;

    setShouldClear((prev) => !prev);
    setExternalStrokes([]);

    channelRef.current?.send({
      type: "broadcast",
      event: "clear",
    });
  };

  const handleSlideChange = (index: number) => {
    setCurrentSlide(index);

    if (isPresenter) {
      // Clear canvas on slide change
      handleClear();

      channelRef.current?.send({
        type: "broadcast",
        event: "slide-change",
        payload: { slideIndex: index },
      });
    }
  };

  const handleColorChange = (color: string) => {
    setSelectedColor(color);

    if (isPresenter) {
      channelRef.current?.send({
        type: "broadcast",
        event: "color-change",
        payload: { color },
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl mb-1">Live Product Showcase</h1>
              <p className="text-slate-400">
                Collaborate in real-time with your team
              </p>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-slate-400" />
                <span className="text-slate-300">
                  {viewerCount} viewer{viewerCount !== 1 ? "s" : ""}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id="presenter-mode"
                  checked={isPresenter}
                  onCheckedChange={setIsPresenter}
                />
                <Label htmlFor="presenter-mode" className="cursor-pointer">
                  {isPresenter ? "Presenter Mode" : "Viewer Mode"}
                </Label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      {isPresenter && (
        <div className="bg-slate-800/50 border-b border-slate-700">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <Label className="text-slate-300 mb-2 block">
                  Drawing Color
                </Label>
                <ColorPicker
                  selectedColor={selectedColor}
                  onColorChange={handleColorChange}
                  disabled={!isPresenter}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleClear}
                  variant="outline"
                  className="bg-slate-700 border-slate-600 hover:bg-slate-600"
                >
                  <Eraser className="w-4 h-4 mr-2" />
                  Clear Canvas
                </Button>
              </div>

              <div className="ml-auto">
                <Badge
                  variant="outline"
                  className="bg-blue-500/20 text-blue-300 border-blue-500"
                >
                  <Share2 className="w-3 h-3 mr-1" />
                  Live
                </Badge>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="relative max-w-7xl mx-auto px-6 py-8">
        <div className="relative bg-white rounded-xl overflow-hidden shadow-2xl">
          {/* Product Carousel */}
          <div className="relative">
            <Carousel setApi={setCarouselApi} opts={{ loop: true }}>
              <CarouselContent>
                {products.map((product) => (
                  <CarouselItem key={product.id} className="outline-none">
                    <div style={{ height: "600px" }}>
                      <ProductCard product={product} />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>

              {/* Canvas Overlay - positioned after carousel content */}
              <div className="absolute inset-0 z-10 pointer-events-none">
                <DrawingCanvas
                  onDraw={handleDraw}
                  externalStrokes={externalStrokes}
                  canDraw={isPresenter}
                  color={selectedColor}
                  onClear={handleClear}
                  shouldClear={shouldClear}
                />
              </div>

              {/* Navigation Arrows */}
              {isPresenter && (
                <>
                  <CarouselPrevious className="left-4 -translate-x-0 w-12 h-12 bg-slate-800/80 hover:bg-slate-800 border-slate-700 z-20" />
                  <CarouselNext className="right-4 translate-x-0 w-12 h-12 bg-slate-800/80 hover:bg-slate-800 border-slate-700 z-20" />
                </>
              )}
            </Carousel>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 bg-slate-800 rounded-lg p-6">
          <h3 className="mb-3">How it works</h3>
          <div className="grid md:grid-cols-2 gap-4 text-slate-300">
            <div>
              <strong className="text-white">Presenter Mode:</strong>
              <ul className="mt-2 space-y-1 list-disc list-inside">
                <li>Navigate through products using arrow buttons</li>
                <li>Draw and highlight features on the canvas</li>
                <li>Choose drawing colors from the palette</li>
                <li>All viewers see your actions in real-time</li>
              </ul>
            </div>
            <div>
              <strong className="text-white">Viewer Mode:</strong>
              <ul className="mt-2 space-y-1 list-disc list-inside">
                <li>Watch the presentation in real-time</li>
                <li>See all highlights and annotations</li>
                <li>Automatically sync with presenter's slides</li>
                <li>Perfect for remote team collaboration</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
