import React, { createContext, useRef, useState } from "react";
import { getAxios } from "../Config/AxiosConfig";
import { retriveData } from "../Utils/Storage";

export const BillContext = createContext();

export default function BillsProvider({ children }) {
  const [BillDetails, setBillDetails] = useState([]);
  const [recurringBills, setRecurringBills] = useState([]);
  const [receiptsList, setReceiptsList] = useState([]);
  const [BillPdfdetails, setBillsPdfDetails] = useState(null);
  const [ReceiptPdfdetails, setReceiptPdfDetails] = useState(null);
  const [bookingBills, setBookingBills] = useState([]);
  const [InitializebookingBills, setInitailizeBookingBills] = useState([])
  const [advanceCreditDetails, setAdvanceCreditDetails] = useState(null);
  const [InitializeRecordPaymentDetails, setInitializeRecordPaymentDetails] = useState(null)
  const [InitializeDiscountDetails, setInitializeDiscountDetails] = useState(null)
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [refundError, setRefundError] = useState("");
  const [retainerInvoiceDetail, setRetainerInvoiceDetail] = useState(null)
  const [availablerecurringInvoices, setAvailableRecurringInvoices] = useState([]);
  const [onlyReceiptList, setOnlyReceiptList] = useState([])
  // Bumped on every page-1 receipt request (filter / reset / search) so a
  // slower "load more" response from the previous list can't append to the new one.
  const receiptRequestIdRef = useRef(0);
  const [onlyBillList, setOnlyBillsList] = useState([])
  // Filters of the last page-1 invoice request — "load more" on the Bills page reuses them
  const lastBillFilters = useRef({});
  const [bookingLoadingMore, setBookingLoadingMore] = useState(false);
  // Last filters used for page 1, reused when loading further pages.
  const bookingFiltersRef = useRef({});
  const bookingRequestIdRef = useRef(0);
  const bookingFetchingRef = useRef(false);
  // Page tracking from each response (refs, so load-more never reads stale
  // state or depends on the response's pagination key names).
  const bookingPageRef = useRef(1);
  const bookingHasMoreRef = useRef(false);


  const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data ||
    "Something went wrong";


  // const GetAllBillDetails = async (hostelId) => {
  //   try {
  //     setLoading(true);
  //     const res = await AxiosConfig.get(`v2/bills/new/${hostelId}`);

  //     if (res.status === 200) {
  //       setBillDetails(res.data || []);
  //       return { success: true, data: res.data };
  //     }

  //     return { success: false };
  //   } catch (error) {
  //     const msg = getErrorMessage(error);
  //     setErrorMsg(msg);
  //     return { success: false, message: msg };
  //   } finally {
  //     setLoading(false);
  //   }
  // };


  const GetAllBillDetails = async (hostelId, filters = {}) => {
    try {
      // setLoading(true);
      setErrorMsg("");
      const axios = getAxios();
      console.log("filters", filters);
      const res = await axios.get(`/v2/bills/${hostelId}`, {
        params: {
          startDate: filters.startDate,
          endDate: filters.endDate,
          type: filters.type,
          createdBy: filters.createdBy,
          modes: filters.modes,
          paymentStatus: filters.paymentStatus,
          search: filters.search,
          page: filters?.page,
          size: filters?.size,
        },


        // paramsSerializer: (params) =>
        //   Object.keys(params)
        //     .map((key) => {
        //       const value = params[key];
        //       if (Array.isArray(value)) {
        //         return value.map((v) => `${key}=${v}`).join("&");
        //       }
        //       if (value !== undefined && value !== null && value !== "") {
        //         return `${key}=${value}`;
        //       }
        //       return null;
        //     })
        //     .filter(Boolean)
        //     .join("&"),
      });

      console.log("checkBillsList", res)

      if (res.status === 200) {
        // Use the page WE asked for: page 1 (or no page) replaces the list,
        // later pages only append — a "load more" response must never wipe the list.
        const requestedPage = Number(filters?.page) || 1;
        const newInvoiceList = res?.data?.listInvoices ?? [];
        if (requestedPage === 1) {
          const { page, size, ...rest } = filters || {};
          lastBillFilters.current = rest;
          setBillDetails(res.data || []);
          setOnlyBillsList(newInvoiceList)
        } else {
          if (res?.data && typeof res.data === "object") {
            setBillDetails(prev => ({ ...(Array.isArray(prev) ? {} : prev), ...res.data }));
          }
          setOnlyBillsList((prev) => {
            const seen = new Set(prev.map((c) => c.invoiceId));
            const deduped = newInvoiceList.filter((c) => !seen.has(c.invoiceId));
            return [...prev, ...deduped];
          });
        }

        // setOnlyBillsList(prev => currentPage === 1 ? newInvoiceList : [...prev, ...newInvoiceList])
        // setLoading(false);
        return { success: true, data: res.data };
      }

      return { success: false };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };



  const CreateManualBill = async (payload, hostelId) => {
    try {
      setLoading(true);
      setErrorMsg("");
      const axios = getAxios();
      const res = await axios.post(
        `/v2/bills/manual/${payload.customerId}`,
        payload
      );


      if (res.status === 200 || res.status === 201) {
        if (hostelId) {
          await GetAllBillDetails(hostelId);
        }

        return { success: true, data: res.data };
      }

      return { success: false, message: "Failed to create bill" };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const UpdateBill = async ({ hostelId, invoiceId, payload }) => {
    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.put(
        `/v2/bills/${hostelId}/${invoiceId}`,
        payload
      );

      if (res.status === 200) {
        await GetAllBillDetails(hostelId);

        return { success: true, data: res.data };
      }

      return { success: false, message: "Update failed" };
    } catch (error) {
      const msg = getErrorMessage(error);
      console.log(error)
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };


  const RecordPayment = async ({ hostelId, invoiceId, data }) => {
    try {
      setLoading(true);
      setErrorMsg("");
      const axios = getAxios();
      const res = await axios.post(
        `/v2/transaction/${hostelId}/${invoiceId}`,
        data
      );

      if (res.status === 200) {
        await GetAllBillDetails(hostelId);

        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Payment failed",
      };
    } catch (error) {
      const msg = getErrorMessage(error);

      if (
        error?.code === "ERR_BAD_REQUEST" &&
        (error?.response?.status === 400 ||
          error?.response?.status === 403)
      ) {
        return {
          success: false,
          payableAmount: error.response.data,
        };
      }

      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };


  //  REFUND DETAILS
  const GetInitializeRefundDetails = async ({ hostelId, invoiceId }) => {
    try {
      setLoading(true);
      setErrorMsg("");
      const axios = getAxios();
      const res = await axios.get(
        `/v2/bills/refund/${hostelId}/${invoiceId}`
      );

      if (res.status === 200) {
        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch refund details",
      };
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data ||
        "Something went wrong";

      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };


  const CreateRefund = async ({ hostelId, invoiceId, payload }) => {
    try {
      setLoading(true);
      setRefundError("");
      const axios = getAxios();
      const res = await axios.post(
        `/v2/transaction/refund/${hostelId}/${invoiceId}`,
        payload

      );

      if (res.status === 200) {
        return {
          success: true,
          data: res.data,
        };
      }

      return { success: false, message: "Refund failed" };
    } catch (error) {
      const status = error?.response?.status;

      if (status === 400 || status === 403) {
        setRefundError(error?.response?.data);
        return {
          success: false,
          refundableError: error?.response?.data,
        };
      }

      return {
        success: false,
        message: getErrorMessage(error),
      };
    } finally {
      setLoading(false);
    }
  };




  const GetRecurringBills = async (hostelId) => {
    try {
      setLoading(true);
      setErrorMsg("");
      const axios = getAxios();
      const res = await axios.get(
        `/v2/customers/config/${hostelId}`
      );

      if (res.status === 200) {
        setRecurringBills(res.data || []);

        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch recurring bills",
      };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };


  // UPDATE RECURRING BILL STATUS
  // ----------------------------------
  const UpdateTenantRecurringStatus = async ({
    hostelId,
    customerId,
    status, // boolean
  }) => {
    if (!hostelId || !customerId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const body = {
        status: String(status), // API expects "true" / "false"
      };
      const axios = getAxios();
      const res = await axios.put(
        `/v2/customers/config/${hostelId}/${customerId}`,
        body
      );

      if (res.status === 200) {
        setRecurringBills((prev) => {
          if (!prev?.customers) return prev;

          return {
            ...prev,
            customers: prev.customers.map((c) =>
              c.customerId === customerId
                ? { ...c, currentStatus: status }
                : c
            ),
          };
        });

        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to update recurring status",
      };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };


  // GET RECEIPTS LIST
  // ----------------------------------
  const GetReceiptsList = async (hostelId) => {
    if (!hostelId) {
      return { success: false, message: "Invalid hostelId" };
    }

    try {
      setLoading(true);
      setErrorMsg("");
      const axios = getAxios();
      const res = await axios.get(
        `/v2/bills/receipts/${hostelId}`
      );

      if (res.status === 200) {
        console.log("receiptlist", res);

        setReceiptsList(res.data || []);

        return {
          success: true,
          data: res.data || [],
          statusCode: res.status,
        };
      }

      if (res.status === 400) {
        setReceiptsList([]);
        return {
          success: false,
          message: res.data || "No receipts found",
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch receipts",
      };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };

  const ReceiptFilter = async ({
    hostelId,
    keyword = "",
    page = 1,
    size = 20,
    period,
    bankIds = [],
    invoiceType,
    collectedBy = [],
    minAmount,
    maxAmount,
  }) => {
    if (!hostelId) {
      return { success: false, message: "Invalid hostelId" };
    }

    const requestId =
      page === 1 ? ++receiptRequestIdRef.current : receiptRequestIdRef.current;

    try {
      // setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(`/v2/transaction/${hostelId}`, {
        params: {
          keyword,
          page,
          size,
          period,
          bankIds,
          invoiceType,
          collectedBy,
          minAmount,
          maxAmount,
        },
        paramsSerializer: (params) =>
          Object.keys(params)
            .map((key) => {
              const value = params[key];

              if (Array.isArray(value)) {
                if (!value.length) return null;
                return value
                  .map((v) => `${key}=${encodeURIComponent(v)}`)
                  .join("&");
              }

              if (
                value !== undefined &&
                value !== null &&
                value !== ""
              ) {
                return `${key}=${encodeURIComponent(value)}`;
              }

              return null;
            })
            .filter(Boolean)
            .join("&"),
      });
      console.log("checkreceiptpag",res)

      // A newer page-1 request started while this one was in flight
      if (requestId !== receiptRequestIdRef.current) {
        return { success: false, stale: true };
      }

      if (res?.status === 200) {

        console.log("receiptfilter", res);

        // setReceiptsList(res?.data || []);
        // setOnlyReceiptList(prev => [...prev, ...res?.data?.listReceipts] || [])
        const responseData = res.data;
        const newReceipts = Array.isArray(responseData?.listReceipts)
          ? responseData.listReceipts
          : [];

        setReceiptsList(responseData);

        // Decide replace vs append from the page WE requested. On an empty
        // filtered result the API can send currentPage 0/null, which used to
        // fall into the append branch and keep the old list on screen.
        setOnlyReceiptList(prev =>
          page === 1
            ? newReceipts
            : [...prev, ...newReceipts]
        );


        return {
          success: true,
          data: res.data,
        };
      }

      // Non-200 for a fresh (page 1) filter = no results; clear the old list
      if (page === 1) {
        setOnlyReceiptList([]);
      }

      return {
        success: false,
        message: "Failed to fetch receipts",
      };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      // Backend may answer an empty filter with 404: show the empty page,
      // unless a newer filter request has already taken over.
      if (page === 1 && requestId === receiptRequestIdRef.current) {
        setOnlyReceiptList([]);
      }

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };


  const DeleteReceipt = async ({ hostelId, receiptId }) => {
    if (!hostelId || !receiptId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");
      const axios = getAxios();
      const res = await axios.delete(
        `/v2/transaction/receipts/${hostelId}/${receiptId}`
      );
      console.log("receiptDel", res)

      if (res.status === 204) {
        // setReceiptsList((prev) =>
        //   prev.filter((item) => item.transactionId !== receiptId)
        // );
        setReceiptsList((prev) => ({
          ...prev,
          listReceipts: prev.listReceipts.filter(
            (item) => item.transactionId !== receiptId
          ),
        }));

        return {
          success: true,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to delete receipt",
      };
    } catch (error) {
      const status = error?.response?.status;

      if (status === 400 || status === 403) {
        return {
          success: false,
          message: error?.response?.data,
          statusCode: status,
        };
      }

      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };

  const getBillsPdfDetails = async (hostelId, invoiceId) => {
    setLoading(true);
    setErrorMsg("");

    try {
      const axios = getAxios()
      const res = await axios.get(
        `/v2/bills/${hostelId}/${invoiceId}`
      )

      if (res.status === 200) {
        setBillsPdfDetails(res.data)
        console.log("res", res)

        return { success: true, data: res.data }
      }
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };


  const getReceiptPdfDetails = async (hostelId, transactionId) => {
    setLoading(true);
    setErrorMsg("");

    try {
      const axios = getAxios();
      const res = await axios.get(
        `/v2/transaction/${hostelId}/${transactionId}`
      );

      if (res.status === 200) {
        setReceiptPdfDetails(res.data);
        return { success: true, data: res.data };
      }
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const downloadReceipt = async (hostelId, transactionId) => {
    console.log(hostelId)
    console.log("istransactionGet", transactionId)
    if (!hostelId || !transactionId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/transaction/download/${hostelId}/${transactionId}`
      );

      if (res.status === 200) {
        return {
          success: true,
          url: res.data, // 🔥 PDF URL
        };
      }

      return { success: false, message: "Download failed" };
    } catch (error) {
      const msg = getErrorMessage(error);
      console.log("whyError", msg)
      console.log("whyError", error.message)
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const downloadBill = async (hostelId, invoiceId) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/bills/download/${hostelId}/${invoiceId}`
      );

      if (res.status === 200) {
        return {
          success: true,
          url: res.data,
        };
      }

      return { success: false, message: "Download failed" };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  }


  const shareBillOnWhatsapp = async (hostelId, invoiceId) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/bills/share/${hostelId}/${invoiceId}`
      );

      if (res.status === 200) {
        return {
          success: true,
          data: res.data,
        };
      }

      return { success: false, message: "Share failed" };

    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };


  const shareReceiptOnWhatsapp = async (hostelId, transactionId) => {
    if (!hostelId || !transactionId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/transaction/share/${hostelId}/${transactionId}`
      );

      if (res.status === 200) {
        return {
          success: true,
          data: res.data,
        };
      }

      return { success: false, message: "Share failed" };

    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const MarkBillAsUnpaid = async ({ hostelId, invoiceId }) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.put(
        `/v2/bills/unpaid/${hostelId}/${invoiceId}`
      );

      if (res.status === 200) {
        await GetAllBillDetails(hostelId);

        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to mark as unpaid",
      };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };

  const getGlobalBillPdfDetail = async (hostelId) => {
    try {
      setLoading(true)
      setErrorMsg("")
      const axios = getAxios();

      const res = await axios.get("/v2/hostel/config/" + hostelId)
      return res;
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false)
    }
  };

  const postGlobalBilPdfDetails = async (hostelId, payload, formData) => {
    console.log("payload", payload)
    console.log(formData)
    try {

      const axios = getAxios();
      const res = await axios.post("/v2/hostel/config/" + hostelId,
        formData, {
        params: {
          mobile: payload?.mobile,
          email: payload?.email,
          isMobileCustomized: payload?.isMobileCustomized,
          isEmailCustomized: payload?.isEmailCustomized,
          isLogoCustomized: payload?.isLogoCustomized,
          isSignatureCustomized: payload?.isSignatureCustomized,
        },
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
      )
      return res;
    }
    catch (error) {
      console.log(error)
      return { status: error.response.status, message: error.response.data }
    }
  }

  const ApplyBillDiscount = async ({
    hostelId,
    invoiceId,
    discountAmount,
    discountPercentage,
    reason,
  }) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      // const payload = {
      //   discountAmount: discountAmount || 0,
      //   discountPercentage: discountPercentage || 0,
      //   reason: reason || "",
      // };

      const payload = {
        reason: reason || "",
        ...(discountAmount !== undefined && { discountAmount }),
        ...(discountPercentage !== undefined && { discountPercentage }),
      };

      const res = await axios.post(
        `/v2/bills/discount/${hostelId}/${invoiceId}`,
        payload
      );

      if (res.status === 200) {
        await GetAllBillDetails(hostelId);

        return {
          success: true,
          data: res.data,
        };
      }

      return { success: false, message: "Discount failed" };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const UpdateBillDiscount = async ({
    hostelId,
    invoiceId,
    discountAmount,
    discountPercentage,
    reason,
  }) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const payload = {
        reason: reason || "",
        ...(discountAmount !== undefined && { discountAmount }),
        ...(discountPercentage !== undefined && { discountPercentage }),
      };

      const res = await axios.put(
        `/v2/bills/discount/${hostelId}/${invoiceId}`,
        payload
      );

      if (res.status === 200) {
        await GetAllBillDetails(hostelId);

        return {
          success: true,
          data: res.data,
        };
      }

      return { success: false, message: "Discount update failed" };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const DeleteBillDiscount = async ({ hostelId, invoiceId }) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.delete(
        `/v2/bills/discount/${hostelId}/${invoiceId}`
      );

      console.log();


      if (res?.status === 200 || res?.status === 204) {
        await GetAllBillDetails(hostelId);

        return {
          success: true,
          data: res.data,
        };
      }

      return { success: false, message: "Failed to remove discount" };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };


  const deleteTemplateImage = async ({ hostelId, templateId, type }) => {
    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.delete(
        `/v2/hostel/config/template/${hostelId}/${templateId}`,
        {
          data: {
            type: type, // "logo" or "signature"
          },
        }
      );

      return {
        success: true,
        statusCode: res.status,
      };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };

  const GetBillDetailsById = async ({ hostelId, invoiceId }) => {
    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/bills/details/${hostelId}/${invoiceId}`
      );

      if (res.status === 200) {
        return {
          success: true,
          data: res.data,
        };
      }

      return { success: false, message: "Failed to fetch bill details" };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  }

  //  const GetAllBillDetails = async (hostelId, filters = {}) => {
  //   try {
  //     setLoading(true);
  //     setErrorMsg("");
  //     const axios = getAxios();
  //     console.log("filters",filters);
  //     const res = await axios.get(`/v2/bills/${hostelId}`, {
  //       params: {
  //         startDate: filters.startDate,
  //         endDate: filters.endDate,
  //         type: filters.type,
  //         createdBy: filters.createdBy,
  //         modes: filters.modes,
  //         paymentStatus: filters.paymentStatus,
  //         search: filters.search,
  //       },


  //       paramsSerializer: (params) =>
  //         Object.keys(params)
  //           .map((key) => {
  //             const value = params[key];
  //             if (Array.isArray(value)) {
  //               return value.map((v) => `${key}=${v}`).join("&");
  //             }
  //             if (value !== undefined && value !== null && value !== "") {
  //               return `${key}=${value}`;
  //             }
  //             return null;
  //           })
  //           .filter(Boolean)
  //           .join("&"),
  //     });

  //     if (res.status === 200) {
  //       setBillDetails(res.data || []);
  //       return { success: true, data: res.data };
  //     }

  //     return { success: false };
  //   } catch (error) {
  //     const msg = getErrorMessage(error);
  //     setErrorMsg(msg);
  //     return { success: false, message: msg };
  //   } finally {
  //     setLoading(false);
  //   }
  // };




  // const GetAdvanceBookingBills = async (hostelId, filters, page = 1, size = 10) => {
  //   console.log("filteredRetainer", filters)
  //   if (!hostelId) {
  //     return { success: false, message: "Invalid hostelId" };
  //   }

  //   try {
  //     setLoading(true);
  //     setErrorMsg("");

  //     const axios = getAxios();
  //     const params = {
  //       page,
  //       size,
  //       startDate: filters?.startDate,
  //       endDate: filters?.endDate,
  //       name: filters?.name,
  //       type: filters?.type,
  //       period: filters?.period,
  //       floor: filters?.floor,
  //       room: filters?.room,
  //       minAmount: filters?.minAmount,
  //       maxAmount: filters?.maxAmount,
  //     };
  //     console.log("PARAMS TO SEND:", params);

  //     const res = await axios.get(`/v2/bills/advances/${hostelId}`, {
  //       params: {
  //         page,
  //         size,
  //         startDate: filters?.startDate,
  //         endDate: filters?.endDate,
  //         name: filters?.name,
  //         type: filters?.type,
  //         period: filters?.period,
  //         floor: filters?.floor,
  //         room: filters?.room,
  //         minAmount: filters?.minAmount,
  //         maxAmount: filters?.maxAmount
  //       },
  //       paramsSerializer: (params) =>
  //         Object.keys(params)
  //           .map((key) => {
  //             const value = params[key];

  //             if (Array.isArray(value)) {
  //               if (!value.length) return null;
  //               return value
  //                 .map((v) => `${key}=${encodeURIComponent(v)}`)
  //                 .join("&");
  //             }

  //             if (
  //               value !== undefined &&
  //               value !== null &&
  //               value !== ""
  //             ) {
  //               return `${key}=${encodeURIComponent(value)}`;
  //             }

  //             return null;
  //           })
  //           .filter(Boolean)
  //           .join("&"),
  //     });

  //     console.log("Request URL:", res.request?.responseURL);

  //     console.log("AfterFilterRetainer", res)


  //     if (res.status === 200) {
  //       setBookingBills(res?.data || []);
  //       console.log("res", res);
  //       console.log("Balaji")

  //       return {
  //         success: true,
  //         data: res.data,
  //         statusCode: res.status,
  //       };
  //     }

  //     return { success: false, message: "Failed to fetch advance bills" };

  //   } catch (error) {
  //     const msg = getErrorMessage(error);
  //     setErrorMsg(msg);

  //     return {
  //       success: false,
  //       message: msg,
  //     };
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  const GetAdvanceBookingBills = async (
    hostelId,
    filters = {},
    page = 1,
    size = 10
  ) => {
    console.log("filteredRetainer", filters);

    if (!hostelId) {
      return {
        success: false,
        message: "Invalid hostelId",
      };
    }

    const isFirstPage = page === 1;

    // A page-1 request (initial load / filter / refresh) supersedes anything
    // in flight; load-more requests are skipped while another fetch runs.
    if (!isFirstPage && bookingFetchingRef.current) {
      return { success: false, message: "Fetch in progress" };
    }
    bookingFetchingRef.current = true;
    const requestId = ++bookingRequestIdRef.current;

    if (isFirstPage) {
      bookingFiltersRef.current = filters || {};
      bookingPageRef.current = 1;
      bookingHasMoreRef.current = false;
    }

    try {
      if (isFirstPage) setLoading(true);
      else setBookingLoadingMore(true);
      setErrorMsg("");

      const axios = getAxios();

      const params = {
        page,
        size,

        startDate: filters?.startDate || undefined,
        endDate: filters?.endDate || undefined,

        name: filters?.name || undefined,
        period: filters?.period || undefined,
        status: filters?.status || undefined,

        // Web format
        type:
          Array.isArray(filters?.type) && filters.type.length
            ? filters.type
            : undefined,

        // Web sends IDs
        floor:
          Array.isArray(filters?.floor) && filters.floor.length
            ? filters.floor[0]
            : filters?.floor || undefined,

        room:
          Array.isArray(filters?.room) && filters.room.length
            ? filters.room[0]
            : filters?.room || undefined,

        minAmount:
          filters?.minAmount !== undefined &&
            filters?.minAmount !== null &&
            filters?.minAmount !== ""
            ? Number(filters.minAmount)
            : undefined,

        maxAmount:
          filters?.maxAmount !== undefined &&
            filters?.maxAmount !== null &&
            filters?.maxAmount !== ""
            ? Number(filters.maxAmount)
            : undefined,
      };

      console.log("PARAMS TO SEND:", params);

      const res = await axios.get(
        `/v2/bills/advances/${hostelId}`,
        {
          params,

          paramsSerializer: (params) =>
            Object.keys(params)
              .map((key) => {
                const value = params[key];

                if (value === undefined || value === null || value === "") {
                  return null;
                }

                if (Array.isArray(value)) {
                  if (!value.length) return null;

                  return value
                    .map(
                      (v) =>
                        `${key}=${encodeURIComponent(v)}`
                    )
                    .join("&");
                }

                return `${key}=${encodeURIComponent(value)}`;
              })
              .filter(Boolean)
              .join("&"),
        }
      );

      console.log(
        "Request URL:",
        res.request?.responseURL
      );

      if (res.status === 200) {
        // Ignore responses from outdated requests.
        if (requestId !== bookingRequestIdRef.current) {
          return { success: false, stale: true };
        }

        const data = res?.data || {};
        const pageItems = Array.isArray(data?.advanceInvoiceList)
          ? data.advanceInvoiceList
          : [];

        // API may send pagination top-level or nested, as totalPages or
        // totalPage. Without it: a full page means there may be more.
        const pagination = data?.pagination || data?.paginationSummary || data;
        const respPage = Number(pagination?.currentPage) || page;
        const respTotalPages = Number(
          pagination?.totalPages ?? pagination?.totalPage
        );

        if (isFirstPage || pageItems.length > 0) {
          bookingPageRef.current = respPage;
        }
        bookingHasMoreRef.current =
          Number.isFinite(respTotalPages) && respTotalPages > 0
            ? respPage < respTotalPages
            : pageItems.length >= size;

        setBookingBills((prev) => {
          if (isFirstPage) return data;

          const prevList = Array.isArray(prev?.advanceInvoiceList)
            ? prev.advanceInvoiceList
            : [];
          const newList = Array.isArray(data?.advanceInvoiceList)
            ? data.advanceInvoiceList
            : [];
          const existing = new Set(prevList.map((i) => i?.invoiceId));

          return {
            ...data,
            advanceInvoiceList: [
              ...prevList,
              ...newList.filter((i) => !existing.has(i?.invoiceId)),
            ],
          };
        });

        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch advance bills",
      };

    } catch (error) {
      console.log("GetAdvanceBookingBills ERROR:", error);

      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      if (requestId === bookingRequestIdRef.current) {
        bookingFetchingRef.current = false;
        setLoading(false);
        setBookingLoadingMore(false);
      }
    }
  };

  // Fetches the next page of advance/booking bills using the last applied filters.
  const LoadMoreAdvanceBookingBills = async (hostelId, size = 10) => {
    if (!hostelId || bookingFetchingRef.current || !bookingHasMoreRef.current) {
      return { success: false };
    }

    return GetAdvanceBookingBills(
      hostelId,
      bookingFiltersRef.current,
      bookingPageRef.current + 1,
      size
    );
  };
  const GetInitializeAdvanceRedeem = async ({ hostelId, advanceInvoiceId }) => {
    if (!hostelId || !advanceInvoiceId) {
      return { success: false, message: "Invalid data" };
    }

    console.log("soru", hostelId, advanceInvoiceId)
    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/bills/redeem/initialize/${hostelId}/${advanceInvoiceId}`
      );

      if (res.status === 200) {
        setInitailizeBookingBills(res?.data || [])
        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch redeem details",
      };

    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);
      console.log(msg)

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  }

  const ApplyAdvanceToInvoices = async ({
    hostelId,
    invoiceId,
    listItems,
  }) => {

    try {
      setLoading(true);

      const axios = getAxios();

      const res = await axios.post(
        `/v2/bills/redeem/${hostelId}/${invoiceId}`,
        {
          listItems,
        }
      );

      return {
        success: true,
        data: res.data,
      };

    } catch (error) {

      console.log("ERROR", error?.response?.data);

      const message =
        error?.response?.data ||
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "Something went wrong";

      return {
        success: false,
        message,
      };
    }
    finally {
      setLoading(false);
    }
  }


  const GetAdvanceCreditDetails = async ({
    hostelId,
    invoiceId,
    type = "",
  }) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/bills/advances/${hostelId}/${invoiceId}`,
        {
          params: {
            type,
          },
        }
      );

      if (res.status === 200) {
        setAdvanceCreditDetails(res?.data || null);

        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch advance credit details",
      };

    } catch (error) {

      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };

    } finally {
      setLoading(false);
    }
  }


  const GetInitializeRecordPaymentDetails = async ({ hostelId, invoiceId }) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/bills/payment/initialize/${hostelId}/${invoiceId}`
      );

      if (res?.status === 200) {
        setInitializeRecordPaymentDetails(res?.data || [])
        return {
          success: true,
          data: res?.data,
          statusCode: res?.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch payment initialization details",
      };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  }


  const GetInitializeDiscountDetails = async ({ hostelId, invoiceId }) => {
    if (!hostelId || !invoiceId) {
      return { success: false, message: "Invalid data" };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/bills/discount/${hostelId}/${invoiceId}`
      );

      if (res?.status === 200) {
        setInitializeDiscountDetails(res?.data)
        return {
          success: true,
          data: res?.data,
          statusCode: res?.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch discount initialization details",
      };
    } catch (error) {
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  }

  const createRetainderInvoice = async (hostelId, customerId, payload) => {

    setLoading(true)
    try {
      const token = await retriveData("token")
      const axios = getAxios()

      const res = await axios.post(`/v2/retainer/${hostelId}/${customerId}`, payload)

      console.log(res)

      if (res?.status === 201 || 200) {
        return {
          success: true,
          data: res?.data,
          statusCode: res?.status,
        };
      }
    } catch (error) {
      console.log(error)
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false)
    }
  }

  const getRetainerInvoiceDetail = async (hostelId, invoiceId) => {
    setLoading(true)

    try {
      const token = await retriveData("token")
      const axios = getAxios();

      const res = await axios.get(`/v2/retainer/get/${hostelId}/${invoiceId}`);
      console.log("RetainerInvoice", res)

      if (res?.status === 200) {
        setRetainerInvoiceDetail(res?.data)

        return {
          success: true,
          data: res?.data,
          statusCode: res?.status,
        };
      }
    } catch (error) {
      console.log(error)
      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false)
    }
  }

  const ApplyRetainerToInvoices = async ({
    hostelId,
    invoiceId,
    payload,
  }) => {

    try {
      setLoading(true);

      const axios = getAxios();

      const res = await axios.post(
        `/v2/retainer/redeem/${hostelId}/${invoiceId}`, payload);

      console.log("appliedretainersin", res)

      return {
        success: true,
        data: res.data,
      };

    } catch (error) {

      console.log("ERRORRetinar", error?.response?.data);
      console.log("messageRetiner", error?.response?.data?.message)

      const message =
        error?.response?.data ||
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "Something went wrong";
      console.log(message)

      return {
        success: false,
        message,
      };
    }
    finally {
      setLoading(false);
    }
  }

  const CreateManualInvoice = async ({ hostelId, customerId, payload }) => {
    if (!hostelId || !customerId) {
      return {
        success: false,
        message: "Invalid hostelId or customerId",
      };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.post(
        `/v2/bills/manual/${hostelId}/${customerId}`,
        payload
      );

      if (res?.status === 200 || res?.status === 201) {

        console.log("res", res);

        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to create manual invoice",
      };
    } catch (error) {
      console.log("err", error);

      const msg = getErrorMessage(error);
      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  }


  // GET AVAILABLE RECURRING INVOICES FOR REVIEW
  const GetRecurringInvoicesForReview = async (hostelId) => {
    if (!hostelId) {
      return {
        success: false,
        message: "Invalid hostelId",
      };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const res = await axios.get(
        `/v2/bills/recurring/${hostelId}`
      );

      if (res?.status === 200) {
        setAvailableRecurringInvoices(res?.data || []);

        return {
          success: true,
          data: res?.data || [],
          statusCode: res?.status,
        };
      }

      return {
        success: false,
        message: "Failed to fetch recurring invoices",
      };
    } catch (error) {
      console.log(
        "GetRecurringInvoicesForReview ERROR:",
        error?.response?.data || error
      );

      const msg = getErrorMessage(error);

      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
      };
    } finally {
      setLoading(false);
    }
  };


  // UPDATE RECURRING BILL ITEM AMOUNT

  const UpdateRecurringBillItem = async ({
    hostelId,
    invoiceId,
    itemId,
    name,
    draftAmount,
  }) => {
    if (!hostelId || !invoiceId || !itemId) {
      return {
        success: false,
        message: "Invalid data",
      };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const payload = {
        name: name || "",
        draftAmount: Number(draftAmount || 0),
      };

      console.log(
        "UPDATE RECURRING ITEM:",
        {
          hostelId,
          invoiceId,
          itemId,
          payload,
        }
      );

      const res = await axios.put(
        `/v2/bills/recurring/${hostelId}/${invoiceId}/${itemId}`,
        payload
      );

      if (res.status === 200) {
        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to update recurring item",
      };

    } catch (error) {
      const msg = getErrorMessage(error);

      console.log(
        "UPDATE RECURRING ITEM ERROR:",
        error?.response?.data || error
      );

      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
        statusCode: error?.response?.status,
      };

    } finally {
      setLoading(false);
    }
  };

  // DELETE RECURRING BILL ITEM
  const DeleteRecurringBillItem = async ({
    hostelId,
    invoiceId,
    itemId,
  }) => {
    if (!hostelId || !invoiceId || !itemId) {
      return {
        success: false,
        message: "Invalid data",
      };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      console.log("DELETE RECURRING ITEM:", {
        hostelId,
        invoiceId,
        itemId,
      });

      const res = await axios.delete(
        `/v2/bills/recurring/${hostelId}/${invoiceId}/${itemId}`
      );

      if (res.status === 200 || res.status === 204) {
        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to delete recurring item",
      };
    } catch (error) {
      const msg = getErrorMessage(error);

      console.log(
        "DELETE RECURRING ITEM ERROR:",
        error?.response?.data || error
      );

      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
        statusCode: error?.response?.status,
      };
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // GENERATE ALL RECURRING INVOICES
  // =====================================================
  // =====================================================
  // GENERATE RECURRING INVOICES
  // =====================================================

  const GenerateAllRecurringInvoices = async (hostelId, invoiceIds = []) => {
    if (!hostelId) {
      return {
        success: false,
        message: "Invalid hostelId",
      };
    }

    // if (!Array.isArray(invoiceIds) || invoiceIds.length === 0) {
    //   return {
    //     success: false,
    //     message: "Please select at least one invoice",
    //   };
    // }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      console.log("GENERATE RECURRING INVOICES:", {
        hostelId,
        invoiceIds,
      });

      const res = await axios.post(
        `/v2/bills/recurring/manual/${hostelId}`,
        invoiceIds
      );

      if (res?.status === 200 || res?.status === 201) {
        return {
          success: true,
          data: res?.data,
          statusCode: res?.status,
        };
      }

      return {
        success: false,
        message: "Failed to generate recurring invoices",
      };

    } catch (error) {
      console.log(
        "GenerateRecurringInvoices ERROR:",
        error?.response?.data || error
      );

      const msg = getErrorMessage(error);

      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
        statusCode: error?.response?.status,
      };

    } finally {
      setLoading(false);
    }
  };


  // =====================================================
  // ADD NEW RECURRING BILL ITEM
  // =====================================================

  const AddRecurringBillItem = async ({
    hostelId,
    invoiceId,
    name,
    amount,
  }) => {
    if (!hostelId || !invoiceId || !name || amount === undefined || amount === null) {
      return {
        success: false,
        message: "Invalid data",
      };
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const axios = getAxios();

      const payload = [
        {
          name: name.trim(),
          amount: Number(amount),
        },
      ];

      console.log("ADD RECURRING ITEM:", {
        hostelId,
        invoiceId,
        payload,
      });

      const res = await axios.post(
        `/v2/bills/recurring/${hostelId}/${invoiceId}`,
        payload
      );

      if (res?.status === 200 || res?.status === 201) {
        return {
          success: true,
          data: res.data,
          statusCode: res.status,
        };
      }

      return {
        success: false,
        message: "Failed to add recurring item",
      };

    } catch (error) {
      const msg = getErrorMessage(error);

      console.log(
        "ADD RECURRING ITEM ERROR:",
        error?.response?.data || error
      );

      setErrorMsg(msg);

      return {
        success: false,
        message: msg,
        statusCode: error?.response?.status,
      };

    } finally {
      setLoading(false);
    }
  };

  const deleteInvoice=async(hostelId,invoiceId)=>{
    const axios= getAxios();

    try{
      const res= await axios.delete(`/v2/bills/${hostelId}/${invoiceId}`);
      console.log("clear delete",res)
      return {
        success: true,
        message: res?.data || "Deleted Invoice",
      };
    }catch(error){
      const msg = getErrorMessage(error);
      console.log("realerror",msg)
      return {
        success: false,
        message: msg,
        statusCode: error?.response?.status,
      };
    }
  }

  return (
    <BillContext.Provider
      value={{
        BillDetails,
        recurringBills,
        receiptsList,
        BillPdfdetails,
        ReceiptPdfdetails,
        bookingBills,
        setBookingBills,
        InitializebookingBills,
        advanceCreditDetails,
        InitializeRecordPaymentDetails,
        InitializeDiscountDetails,
        availablerecurringInvoices,
        loading,
        errorMsg,
        refundError,
        GetAllBillDetails,
        // GetFilteredBills, 
        CreateManualBill,
        UpdateBill,
        RecordPayment,
        GetInitializeRefundDetails,
        CreateRefund,
        GetRecurringBills,
        UpdateTenantRecurringStatus,
        GetReceiptsList,
        DeleteReceipt,
        getBillsPdfDetails,
        getReceiptPdfDetails,
        downloadReceipt,
        downloadBill,
        shareBillOnWhatsapp,
        shareReceiptOnWhatsapp,
        getGlobalBillPdfDetail,
        postGlobalBilPdfDetails,
        MarkBillAsUnpaid,
        ApplyBillDiscount,
        deleteTemplateImage,
        UpdateBillDiscount,
        DeleteBillDiscount,
        GetBillDetailsById,
        GetAdvanceBookingBills,
        LoadMoreAdvanceBookingBills,
        bookingLoadingMore,
        GetInitializeAdvanceRedeem,
        ApplyAdvanceToInvoices,
        GetAdvanceCreditDetails,
        ReceiptFilter,
        GetInitializeRecordPaymentDetails, GetInitializeDiscountDetails, createRetainderInvoice,
        getRetainerInvoiceDetail, retainerInvoiceDetail, ApplyRetainerToInvoices, setBillDetails, setRecurringBills,
        CreateManualInvoice, GetRecurringInvoicesForReview,
        UpdateRecurringBillItem, DeleteRecurringBillItem,
        GenerateAllRecurringInvoices, AddRecurringBillItem, onlyReceiptList, setOnlyReceiptList,
        onlyBillList,deleteInvoice,lastBillFilters
      }}
    >
      {children}
    </BillContext.Provider>
  )
}
