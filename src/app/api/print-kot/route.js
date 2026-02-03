

// export const runtime = "nodejs";
// export const dynamic = "force-dynamic";

// import { NextResponse } from "next/server";
// import escpos from "escpos";
// import connectDB from "@/lib/mongodb";
// import Order from "@/models/Order";
// escpos.Network = require("escpos-network");

// export async function POST(req) {
//   try {
//     await connectDB();
//     const body = await req.json();

//     const printerIP = "192.168.0.110";
//     const device = new escpos.Network(printerIP);
//     const printer = new escpos.Printer(device);

//     const { tableNumber, items, orderId } = body;

//     // Find all orders for this table
//     const tableOrders = await Order.find({
//       tableNumber: tableNumber,
//       status: { $in: ["pending", "confirmed", "preparing", "ready", "served"] },
//     }).sort({ createdAt: 1 });

//     if (tableOrders.length === 0) {
//       return NextResponse.json({
//         success: false,
//         error: "No active orders found for this table",
//       });
//     }

//     // Use the first order as the main order for this table
//     const mainOrder = tableOrders[0];

//     // Get all previously printed items from KOT history
//     const previouslyPrintedItems = new Set();
//     if (mainOrder.kotHistory && mainOrder.kotHistory.length > 0) {
//       mainOrder.kotHistory.forEach((kot) => {
//         kot.items.forEach((item) => {
//           const key = `${item.name}-${item.specialInstructions || ""}`;
//           previouslyPrintedItems.add(key);
//         });
//       });
//     }

//     // Determine which items are new (not previously printed)
//     const newItems = items.filter((item) => {
//       const key = `${item.itemName}-${item.note || ""}`;
//       return !previouslyPrintedItems.has(key);
//     });

//     // Determine KOT type
//     const kotType =
//       mainOrder.kotHistory && mainOrder.kotHistory.length > 0
//         ? "SUPPLEMENT"
//         : "FRESH";

//     // Items to print
//     const itemsToPrint = kotType === "FRESH" ? items : newItems;

//     if (itemsToPrint.length === 0) {
//       return NextResponse.json({
//         success: false,
//         error: "No new items to print",
//       });
//     }

//     // Generate KOT number
//     const kotNum = (mainOrder.lastKotNumber || 0) + 1;
//     const kotNumber = `KOT-${
//       mainOrder.orderNumber || mainOrder._id.toString().slice(-6)
//     }-${kotNum}`;

//     // Get bill number (order number)
//     const billNumber =
//       mainOrder.orderNumber || mainOrder._id.toString().slice(-8);

//     // Current date and time
//     const now = new Date();
//     const dateStr = now.toLocaleDateString("en-GB", {
//       day: "2-digit",
//       month: "2-digit",
//     });
//     const timeStr = now.toLocaleTimeString("en-US", {
//       hour: "2-digit",
//       minute: "2-digit",
//       hour12: false,
//     });

//     return new Promise((resolve, reject) => {
//       device.open((err) => {
//         if (err) {
//           console.error("Device open error:", err);
//           reject(err);
//           return;
//         }

//         try {
//           // Initialize printer with smaller font
//           printer
//             .encode('CP437')
//             .font("b") // Font B (smaller)
//             .align("CT")
//             .size(0, 0); // Smaller size

//           // KOT TYPE BANNER
//           if (kotType === "FRESH") {
//             printer
//               .style("BU")
//               .text("** FRESH KOT **")
//               .style("NORMAL");
//           } else {
//             printer
//               .style("BU")
//               .text("*SUPPLEMENT KOT*")
//               .style("NORMAL");
//           }

//           // ========== INFO SECTION ==========
//           printer
//             .align("LT")
//             .text("---------------------------")
//             .style("B")
//             .text(`KOT: ${kotNum}  TABLE: ${tableNumber}`)
//             .text(`BILL NO: ${billNumber.slice(-6)}`)
//             .style("NORMAL")
//             .text(`${dateStr} ${timeStr}`)
//             .text("---------------------------");

//           // ========== ITEMS SECTION ==========
//           printer
//             .align("CT")
//             .style("B")
//             .text("*** ITEMS ***")
//             .style("NORMAL")
//             .align("LT");

//           // Items list with full names
//           itemsToPrint.forEach((item, index) => {
//             printer
//               .style("B")
//               .text(`${index + 1}. ${item.itemName}`)
//               .style("NORMAL")
//               .text(`   Qty: ${item.quantity}`);

//             // Note line
//             if (item.note && item.note.trim()) {
//               printer.text(`   Note: ${item.note.trim()}`);
//             }
            
//             printer.text(""); // Blank line between items
//           });

//           // ========== FOOTER ==========
//           printer
//             .text("---------------------------")
//             .align("CT")
//             .style("B")
//             .text(`TOTAL: ${itemsToPrint.length} ITEM${itemsToPrint.length > 1 ? 'S' : ''}`)
//             .style("NORMAL")
//             .text("---------------------------")
//             .text("")
//             .text("===========================")
//             .text("")
//             .text("");

//           // Cut the paper
//           printer
//             .cut()
//             .close();

//           // Update order with KOT history
//           const kotHistoryEntry = {
//             kotNumber,
//             kotType,
//             items: itemsToPrint.map((item) => ({
//               name: item.itemName,
//               quantity: item.quantity,
//               specialInstructions: item.note || "",
//             })),
//             printedAt: now,
//           };

//           Order.findByIdAndUpdate(mainOrder._id, {
//             $push: { kotHistory: kotHistoryEntry },
//             $inc: { lastKotNumber: 1 },
//           }).exec();

//           resolve(
//             NextResponse.json({
//               success: true,
//               kotType,
//               kotNumber,
//               itemsPrinted: itemsToPrint.length,
//             })
//           );
//         } catch (err) {
//           console.error("Printer Error:", err);
//           reject(err);
//         }
//       });
//     });
//   } catch (e) {
//     console.error("KOT Printing Error:", e);
//     return NextResponse.json({
//       success: false,
//       error: e.message,
//     });
//   }
// }

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import escpos from "escpos";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
escpos.Network = require("escpos-network");

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const printerIP = "192.168.0.110";
    const device = new escpos.Network(printerIP);
    const printer = new escpos.Printer(device);

    const { tableNumber, items, orderId } = body;

    // Find all orders for this table
    const tableOrders = await Order.find({
      tableNumber: tableNumber,
      status: { $in: ["pending", "confirmed", "preparing", "ready", "served"] },
    }).sort({ createdAt: 1 });

    if (tableOrders.length === 0) {
      return NextResponse.json({
        success: false,
        error: "No active orders found for this table",
      });
    }

    // Use the first order as the main order for this table
    const mainOrder = tableOrders[0];

    // Get all previously printed items from KOT history
    const previouslyPrintedItems = new Set();
    if (mainOrder.kotHistory && mainOrder.kotHistory.length > 0) {
      mainOrder.kotHistory.forEach((kot) => {
        kot.items.forEach((item) => {
          const key = `${item.name}-${item.specialInstructions || ""}`;
          previouslyPrintedItems.add(key);
        });
      });
    }

    // Determine which items are new (not previously printed)
    const newItems = items.filter((item) => {
      const key = `${item.itemName}-${item.note || ""}`;
      return !previouslyPrintedItems.has(key);
    });

    // Determine KOT type
    const kotType =
      mainOrder.kotHistory && mainOrder.kotHistory.length > 0
        ? "SUPPLEMENT"
        : "FRESH";

    // Items to print
    const itemsToPrint = kotType === "FRESH" ? items : newItems;

    if (itemsToPrint.length === 0) {
      return NextResponse.json({
        success: false,
        error: "No new items to print",
      });
    }

    // Generate KOT number
    const kotNum = (mainOrder.lastKotNumber || 0) + 1;
    const kotNumber = `KOT-${
      mainOrder.orderNumber || mainOrder._id.toString().slice(-6)
    }-${kotNum}`;

    // Get bill number (order number)
    const billNumber =
      mainOrder.orderNumber || mainOrder._id.toString().slice(-8);

    // Current date and time
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
    });
    const timeStr = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    return new Promise((resolve, reject) => {
      device.open((err) => {
        if (err) {
          console.error("Device open error:", err);
          reject(err);
          return;
        }

        try {
          // Initialize printer in NORMAL horizontal mode
          printer
            .encode('CP437')
            .font("a") // Font A (normal size)
            .align("CT")
            .size(1, 1) // Normal size (not enlarged, not reduced)
            .hardware('init'); // Reset printer to default state

          // KOT TYPE BANNER
          if (kotType === "FRESH") {
            printer
              .style("BU")
              .text("--- FRESH KOT ---")
              .style("NORMAL");
          } else {
            printer
              .style("BU")
              .text("--- SUPPLEMENT KOT ---")
              .style("NORMAL");
          }

          // ========== INFO SECTION ==========
          printer
            .align("LT")
            .text("--------------------------------")
            .style("B")
            .text(`KOT: ${kotNum}     TABLE: ${tableNumber}`)
            .text(`BILL NO: ${billNumber.slice(-6)}`)
            .style("NORMAL")
            .text(`${dateStr}  ${timeStr}`)
            .text("--------------------------------");

          // ========== ITEMS SECTION ==========
          printer
            .align("CT")
            .style("B")
            .text("------------- ITEMS -----------------")
            .style("NORMAL")
            .text("--------------------------------")
            .align("LT");

          // Items list with full names
          itemsToPrint.forEach((item, index) => {
            printer
              .style("B")
              .text(`${index + 1}. ${item.itemName}`)
              .style("NORMAL")
              .text(`   Qty: ${item.quantity}`);

            // Note line
            if (item.note && item.note.trim()) {
              printer.text(`   Note: ${item.note.trim()}`);
            }
            
            printer.text(""); // Blank line between items
          });

          // ========== FOOTER ==========
          printer
            .text("--------------------------------")
            .align("CT")
            .style("B")
            .text(`TOTAL QUANTITY: ${itemsToPrint.length}`)
            .style("NORMAL")
            .text("--------------------------------")
            .text("");

          // Cut the paper
          printer
            .cut()
            .close();

          // Update order with KOT history
          const kotHistoryEntry = {
            kotNumber,
            kotType,
            items: itemsToPrint.map((item) => ({
              name: item.itemName,
              quantity: item.quantity,
              specialInstructions: item.note || "",
            })),
            printedAt: now,
          };

          Order.findByIdAndUpdate(mainOrder._id, {
            $push: { kotHistory: kotHistoryEntry },
            $inc: { lastKotNumber: 1 },
          }).exec();

          resolve(
            NextResponse.json({
              success: true,
              kotType,
              kotNumber,
              itemsPrinted: itemsToPrint.length,
            })
          );
        } catch (err) {
          console.error("Printer Error:", err);
          reject(err);
        }
      });
    });
  } catch (e) {
    console.error("KOT Printing Error:", e);
    return NextResponse.json({
      success: false,
      error: e.message,
    });
  }
}