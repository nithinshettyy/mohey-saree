import React, { useState, useEffect } from "react";
import { Star, CheckCircle, XCircle, MessageSquare, Loader2, Send } from "lucide-react";
import { db } from "../../services/firebase";
import { collection, getDocs, doc, updateDoc, getDoc } from "firebase/firestore";

export default function ReviewsManager() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Admin Reply Input states
  const [activeReplyId, setActiveReplyId] = useState("");
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "reviews"));
      setReviews(
        snap.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds)
      );
    } catch (e) {
      console.error(e);
      // Fallback mocks
      setReviews([
        { id: "REV-001", productName: "Crimson Kanjivaram", customerName: "Deepika S.", rating: 5, comment: "Magnificent weave!", status: "Pending", createdAt: new Date() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleModerate = async (reviewId, status) => {
    try {
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
      
      let success = false;
      try {
        const response = await fetch(`${apiBase}/api/reviews/${reviewId}/moderate`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status })
        });
        if (response.ok) success = true;
      } catch (err) {
        console.warn("Express review endpoint offline. Direct writing to Firestore.");
        
        // Direct write update
        const rRef = doc(db, "reviews", reviewId);
        await updateDoc(rRef, { status });

        // Update product average rating
        if (status === "Approved") {
          const rev = reviews.find(r => r.id === reviewId);
          if (rev) {
            const pRef = doc(db, "products", rev.productId);
            const pSnap = await getDoc(pRef);
            if (pSnap.exists()) {
              const pData = pSnap.data();
              const currentCount = pData.reviewsCount || 0;
              const currentAvg = pData.ratings || 0;
              const newCount = currentCount + 1;
              const newAvg = ((currentAvg * currentCount) + rev.rating) / newCount;
              await updateDoc(pRef, {
                reviewsCount: newCount,
                ratings: parseFloat(newAvg.toFixed(1))
              });
            }
          }
        }

        success = true;
      }

      if (success) {
        setReviews(prev =>
          prev.map(r => r.id === reviewId ? { ...r, status } : r)
        );
      }
    } catch (e) {
      console.error("Moderate review failed:", e);
    }
  };

  const handleSendReply = async (reviewId) => {
    if (!replyText.trim()) return;
    setSubmittingReply(true);

    try {
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
      
      let success = false;
      try {
        const response = await fetch(`${apiBase}/api/reviews/${reviewId}/reply`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reply: replyText.trim() })
        });
        if (response.ok) success = true;
      } catch (err) {
        // Direct update
        await updateDoc(doc(db, "reviews", reviewId), { reply: replyText.trim() });
        success = true;
      }

      if (success) {
        setReviews(prev =>
          prev.map(r => r.id === reviewId ? { ...r, reply: replyText.trim() } : r)
        );
        setReplyText("");
        setActiveReplyId("");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-800 tracking-wider">REVIEWS MODERATION</h1>
        <p className="text-xs text-slate-400 mt-0.5">Approve, reject, or reply to customer ratings and comments</p>
      </div>

      {/* Reviews Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm animate-fade-in">
        {loading ? (
          <div className="flex h-[30vh] items-center justify-center">
            <Loader2 className="animate-spin text-primary mr-2" size={20} />
            <span className="text-xs text-slate-500 font-semibold tracking-wider">Loading reviews list...</span>
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-16 text-xs text-slate-400 italic">No customer reviews submitted yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-cream border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="p-4">Product Details</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4 w-1/3">Comment / Response</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 w-40 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-light text-slate-600">
                {reviews.map(rev => {
                  const date = rev.createdAt?.seconds 
                    ? new Date(rev.createdAt.seconds * 1000) 
                    : new Date(rev.createdAt);

                  return (
                    <tr key={rev.id} className="hover:bg-slate-50/50 align-top">
                      <td className="p-4">
                        <p className="font-semibold text-slate-800">{rev.productName}</p>
                        <span className="text-[9px] text-slate-400 font-mono uppercase">ID: {rev.productId}</span>
                      </td>
                      <td className="p-4 font-medium text-slate-700">
                        <p>{rev.customerName}</p>
                        <span className="text-[9px] text-slate-400">{date.toLocaleDateString("en-IN")}</span>
                      </td>
                      <td className="p-4">
                        <div className="flex space-x-0.5 text-accent">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              size={12}
                              className={i < rev.rating ? "fill-accent text-accent" : "text-slate-200"}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="p-4 space-y-3">
                        <p className="italic text-slate-500">"{rev.comment}"</p>
                        
                        {/* Display existing reply */}
                        {rev.reply && (
                          <div className="bg-cream border-l-2 border-primary p-2.5 rounded text-[10px] italic">
                            <span className="font-bold text-primary block">Admin Response:</span>
                            <span className="text-slate-600">"{rev.reply}"</span>
                          </div>
                        )}

                        {/* Expandable reply editor */}
                        {activeReplyId === rev.id ? (
                          <div className="flex items-center space-x-2 pt-2 animate-fade-in">
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Type response..."
                              className="flex-1 bg-cream border border-slate-200 rounded p-1.5 text-[10.5px] focus:outline-none"
                            />
                            <button
                              onClick={() => handleSendReply(rev.id)}
                              disabled={submittingReply || !replyText.trim()}
                              className="p-2 bg-primary hover:bg-primary-light text-cream rounded flex items-center justify-center"
                            >
                              <Send size={11} />
                            </button>
                            <button
                              onClick={() => {
                                setActiveReplyId("");
                                setReplyText("");
                              }}
                              className="p-2 border border-slate-200 rounded hover:bg-slate-50 text-slate-400"
                            >
                              X
                            </button>
                          </div>
                        ) : (
                          !rev.reply && rev.status === "Approved" && (
                            <button
                              onClick={() => {
                                setActiveReplyId(rev.id);
                                setReplyText("");
                              }}
                              className="text-[10px] text-primary font-bold uppercase hover:underline flex items-center mt-1"
                            >
                              <MessageSquare size={11} className="mr-1" /> Post Response
                            </button>
                          )
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                          rev.status === "Approved" 
                            ? "bg-emerald-50 text-emerald-700" 
                            : rev.status === "Rejected"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}>
                          {rev.status || "Pending"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center space-x-4">
                          {rev.status !== "Approved" && (
                            <button
                              onClick={() => handleModerate(rev.id, "Approved")}
                              className="text-slate-400 hover:text-emerald-600 transition-colors"
                              title="Approve Review"
                            >
                              <CheckCircle size={15} />
                            </button>
                          )}
                          
                          {rev.status !== "Rejected" && (
                            <button
                              onClick={() => handleModerate(rev.id, "Rejected")}
                              className="text-slate-400 hover:text-red-500 transition-colors"
                              title="Reject Review"
                            >
                              <XCircle size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
