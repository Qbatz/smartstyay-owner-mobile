import React, { createContext, useContext, useState } from "react";
import { getAxios } from "../Config/AxiosConfig";
import { retriveData } from "../Utils/Storage";
import qs from "qs";

const ElectricityContext = createContext();
export const UseSetting = () => useContext(ElectricityContext);


export const SettingProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [Reportsdetails, setReportsDetails] = useState(null)
  const [invoiceReports, setInvoiceReports] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [billingRuleData, setBillingRuleData] = useState("")
  const [consolidateInvoice,setConsolidatedInvoice]=useState(null)

  const getElectricity = async (hostelId) => {
    try {
      setLoading(true)
      const token = await retriveData("token");
      console.log("token", token, hostelId)
      const axios = getAxios();
      const res = await axios.get(
        `/v2/hostel/electricity/${hostelId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      console.log("res", res);


      return { success: true, data: res.data };

    } catch (err) {
      return { success: false, data: err.response?.data || err.message };
    }
    finally {
      setLoading(false)
    }
  };



  const updateElectricity = async (hostelId, unitPrice) => {
    try {
      const token = await retriveData("token");

      const body = { unitPrice };
      const axios = getAxios();
      const res = await axios.put(
        `/v2/hostel/electricity/${hostelId}`,
        body,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      console.log("res", res);


      console.log("UPDATE EB SUCCESS →", res.data);
      return { success: true, data: res.data };

    } catch (err) {
      console.log("UPDATE EB ERROR →", err);
      return { success: false, data: err.response?.data };
    }
  };

  const NewupdateElectricityRule = async (hostelId, payload) => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();

      const query = new URLSearchParams({
        typeofReading: payload.typeOfReading,   // ✅ FIX
        charge: payload.charge ?? 0,
        shouldIncludeInRent: payload.shouldIncludeInRent,
        frequent: payload.frequent || "MONTHLY",
      }).toString();;

      const url = `/v2/hostel/electricity/config/${hostelId}?${query}`;

      console.log("EB CONFIG URL →", url);

      const res = await axios.put(url, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return { success: true, data: res.data };

    } catch (err) {
      console.log("EB CONFIG ERROR →", err?.response?.data);
      return { success: false, data: err?.response?.data };
    }
  };

  const changeRoomHostelElectricity = async (payload) => {
    try {
      const token = await retriveData("token");

      const query = new URLSearchParams({
        isRoomBased: payload.isRoomBased,
        isHostelBased: payload.isHostelBased,
        isProRate: payload.isProRate ?? true,
        calculationStartingDate:
          payload.calculationStartingDate ?? Math.floor(Date.now() / 1000), // FIXED!!
        frequent: payload.frequent ?? "monthly",
        shouldIncludeInRent: payload.shouldIncludeInRent ?? true,
      }).toString();

      const url = `/v2/hostel/electricity/config/${payload.hostelId}?${query}`;

      console.log("🔵 FINAL EB CONFIG URL →", url);
      const axios = getAxios();
      const res = await axios.put(url, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log("🟢 EB CONFIG SUCCESS →", res.data);
      return { success: true, data: res.data };

    } catch (err) {
      console.log("🔴 EB CONFIG ERROR →", err.response?.data || err.message);
      return { success: false, data: err.response?.data || err.message };
    }
  };


  const getBillingConfig = async (hostelId) => {
    try {
      setLoading(true);
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.get(
        `/v2/hostel/config/billing/${hostelId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBillingRuleData(res?.data)
      return { success: true, data: res.data };

    } catch (err) {
      return { success: false, data: err.response?.data || err.message };
    }
    finally {
      setLoading(false);
    }
  };

  const addBillingRecurring = async (payload) => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.put(
        `/v2/hostel/config/billing/${payload.hostelId}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      return { success: true, data: res.data };

    } catch (err) {
      return { success: false, data: err?.response?.data || err?.messag };
    }
  };

  const getRoleByHostel = async (hostelId) => {
    try {
      setLoading(true);   // 🔵 START LOADER

      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.get(
        `/v2/role/hostel/${hostelId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      return { success: true, data: res.data };

    } catch (err) {
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);  // 🟢 STOP LOADER
    }
  };

  // const getRoleByHostel = async (hostelId) => {
  //    const [loading, setLoading] = useState(false);
  //   try {
  //     const token = await retriveData("token");

  //     const res = await AxiosConfig.get(
  //       `/v2/role/hostel/${hostelId}`,
  //       {
  //         headers: {
  //           Authorization: `Bearer ${token}`,
  //         },
  //       }
  //     );

  //     return { success: true, data: res.data };

  //   } catch (err) {
  //     return {
  //       success: false,
  //       data: err.response?.data || err.message,
  //     };
  //   }
  // };

  const getRoleModules = async () => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.get(
        "/v2/role/modules",
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      return { success: true, data: res.data };

    } catch (err) {
      return { success: false, data: err.response?.data || err.message };
    }
  };
  const addRole = async (payload) => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.post(
        "/v2/role",
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      return { success: true, data: res.data };

    } catch (err) {
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    }
  };

  const updateRole = async (id, payload) => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.put(
        `/v2/role/${id}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      return { success: true, data: res.data };
    } catch (err) {
      return { success: false, data: err.response?.data || err.message };
    }
  };
  // SettingContext.js

  const deleteRole = async (roleId) => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.delete(
        `/v2/role/${roleId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return { success: true, data: res.data };

    } catch (err) {
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    }
  };
  const getUsersByHostel = async (hostelId) => {
    try {
      setLoading(true);
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.get(
        `/v2/profile/users-list/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return { success: true, data: res.data };

    } catch (err) {
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };
  const addUser = async (hostelId, payload) => {
    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.post(
        `/v2/profile/add-user/${hostelId}`, // ✅ IMPORTANT
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      return { success: true, data: res.data };

    } catch (err) {
      console.log("ADD USER ERROR →", err.response?.data);
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };

  const updateUser = async (hostelId, userId, payload) => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.put(
        `/v2/profile/users/${hostelId}/${userId}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      return { success: true, data: res.data };
    } catch (err) {
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    }
  };
  // const deleteUser = async (userId) => {
  //   try {
  //     const res = await api.delete(`/v2/profile/delete-user/${userId}`);
  //     return res.data;
  //   } catch (err) {
  //     return {
  //       success: false,
  //       message: err?.response?.data?.message || "Delete failed",
  //     };
  //   }
  // };

  const deleteUser = async (hostelId, userId) => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();
      const res = await axios.delete(
        `/v2/profile/delete-user/${hostelId}/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return { success: true, data: res.data };

    } catch (err) {
      console.log("DELETE USER ERROR →", err.response?.data || err.message);
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    }
  };

  const getReportsByHostel = async (hostelId) => {
    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const res = await axios.get(
        `/v2/reports/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setReportsDetails(res?.data)
      console.log("REPORTS SUCCESS →", res.data);
      return { success: true, data: res.data };

    } catch (err) {
      console.log("REPORTS ERROR →", err.response?.data || err.message);
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };

  // const GetInvoiceReports = async (hostelId, filters = {}) => {
  //   try {
  //     setLoading(true);

  //     const token = await retriveData("token");
  //     const axios = getAxios();

  //     const res = await axios.get(
  //       `/v2/reports/invoice/${hostelId}`,
  //       {
  //         headers: {
  //           Authorization: `Bearer ${token}`,
  //         },
  //         params: {
  //           startDate: filters?.startDate,
  //           endDate: filters?.endDate,
  //           search: filters?.search,
  //           paymentStatus: filters?.paymentStatus,
  //           invoiceModes: filters?.invoiceModes,
  //           invoiceTypes: filters?.invoiceTypes,
  //           createdBy: filters?.createdBy,
  //           period: filters?.period,
  //           minPaidAmount: filters?.minPaidAmount,
  //           maxPaidAmount: filters?.maxPaidAmount,
  //           minOutstandingAmount: filters?.minOutstandingAmount,
  //           maxOutstandingAmount: filters?.maxOutstandingAmount,
  //           page: filters?.page ?? 0,
  //           size: filters?.size ?? 10,
  //         },
  //       }
  //     );

  //     setInvoiceReports(res?.data);

  //     return {
  //       success: true,
  //       data: res.data,
  //     };

  //   } catch (err) {
  //     return {
  //       success: false,
  //       data: err.response?.data || err.message,
  //     };
  //   } finally {
  //     setLoading(false);
  //   }
  // };



  const GetInvoiceReports = async (hostelId, filters = {}) => {
    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const params = {
        search: filters?.search,
        paymentStatus: filters?.paymentStatus,
        invoiceModes: filters?.invoiceModes,
        invoiceTypes: filters?.invoiceTypes,
        createdBy: filters?.createdBy,
        period: filters?.period,

        minPaidAmount: filters?.minPaidAmount,
        maxPaidAmount: filters?.maxPaidAmount,
        minOutstandingAmount: filters?.minOutstandingAmount,
        maxOutstandingAmount: filters?.maxOutstandingAmount,

        startDate: filters?.startDate,
        endDate: filters?.endDate,

        page: filters?.page ?? 1,
        size: filters?.size ?? 10,
      };

      // remove undefined / null / empty values
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([_, value]) =>
            value !== undefined &&
            value !== null &&
            value !== ""
        )
      );

      const res = await axios.get(
        `/v2/reports/invoice/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: cleanParams,
          paramsSerializer: (params) =>
            qs.stringify(params, { arrayFormat: "repeat" }),
        }
      );

      setInvoiceReports(res.data);

      return {
        success: true,
        data: res.data,
      };
    } catch (err) {
      console.log(
        "INVOICE REPORT ERROR →",
        err.response?.data || err.message
      );

      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };



  const getReceiptRegisterReport = async (hostelId, filters = {}) => {
    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const params = {
        startDate: filters?.startDate,
        endDate: filters?.endDate,
        invoiceType: filters?.invoiceType,
        collectedBy: filters?.collectedBy,
        period: filters?.period,
        paymentMode: filters?.paymentMode,
        page: filters?.page ?? 1,
        size: filters?.size ?? 10,
      };

      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([_, value]) =>
            value !== undefined &&
            value !== null &&
            value !== ""
        )
      );

      const res = await axios.get(
        `/v2/reports/transaction/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: cleanParams,
          paramsSerializer: (params) =>
            qs.stringify(params, {
              arrayFormat: "repeat",
            }),
        }
      );

      return {
        success: true,
        data: res.data,
      };
    } catch (err) {
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };


  const getTenantRegisterReport = async (hostelId, filters = {}) => {
    console.log("karana", filters)
    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const params = {
        startDate: filters?.startDate,
        endDate: filters?.endDate,
        period: filters?.period,
        status: filters?.status,
        floor: filters?.floor,
        room: filters?.room,
        search: filters?.search,
        sharingType: filters?.sharingType,
        page: filters?.page ?? 1,
        size: filters?.size ?? 10,
      };

      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([_, value]) =>
            value !== undefined &&
            value !== null &&
            value !== ""
        )
      );

      const res = await axios.get(
        `/v2/reports/tenants/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: cleanParams,
          paramsSerializer: (params) =>
            qs.stringify(params, {
              arrayFormat: "repeat",
            }),
        }
      );
      console.log("realfilte", res)
      return {
        success: true,
        data: res.data,
      };
    } catch (err) {
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };


  const GetExpenseRegisterReport = async (hostelId, filters = {}) => {
    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const params = {
        startDate: filters?.startDate,
        endDate: filters?.endDate,
        period: filters?.period,
        categoryId: filters?.category,
        paymentMode: filters?.paymentMode,
        createdBy: filters?.createdBy,
        paidTo: filters?.paidTo,
        page: filters?.page ?? 1,
        size: filters?.size ?? 10,
      };

      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([_, value]) =>
            value !== undefined &&
            value !== null &&
            value !== ""
        )
      );

      const res = await axios.get(
        `/v2/reports/expense/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: cleanParams,
          paramsSerializer: (params) =>
            qs.stringify(params, {
              arrayFormat: "repeat",
            }),
        }
      );

      console.log("requestur", res?.config)

      return {
        success: true,
        data: res.data,
      };
    } catch (err) {
      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };

  const downloadReceiptReport = async (hostelId, filters = {}) => {
    if (!hostelId) {
      return {
        success: false,
        message: "Invalid hostelId",
      };
    }

    try {
      setLoading(true);

      console.log("filters", filters);


      const params = {
        startDate: filters?.startDate,
        endDate: filters?.endDate,
        invoiceType: filters?.invoiceType,
        collectedBy: filters?.collectedBy,
        paymentMode: filters?.paymentMode,
        period: filters?.period,
      };

      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([_, value]) =>
            value !== undefined &&
            value !== null &&
            value !== "" &&
            (!Array.isArray(value) || value.length > 0)
        )
      );

      console.log(
        "========== RECEIPT PDF CLEAN PARAMS =========="
      );
      console.log(
        JSON.stringify(cleanParams, null, 2)
      );

      const queryString = qs.stringify(cleanParams, {
        arrayFormat: "repeat",
      });

      console.log(
        "========== RECEIPT PDF QUERY =========="
      );
      console.log("queryString", queryString);

      const token = await retriveData("token");
      const axios = getAxios();

      const pdfUrl =
        `/v2/reports/download/receipts/${hostelId}?${queryString}`;

      console.log(
        "========== RECEIPT PDF URL =========="
      );
      console.log(pdfUrl);

      const res = await axios.get(pdfUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log(
        "========== RECEIPT PDF RESPONSE =========="
      );
      console.log(res);

      if (res.status === 200) {
        return {
          success: true,
          url: res.data,
        };
      }

      return {
        success: false,
        message: "Download failed",
      };

    } catch (err) {
      console.log(
        "========== RECEIPT PDF ERROR =========="
      );
      console.log(
        err.response?.data || err.message
      );

      return {
        success: false,
        message:
          err.response?.data || err.message,
      };

    } finally {
      setLoading(false);
    }
  };

  const downloadExpenseReport = async (hostelId, filters) => {
    if (!hostelId) {
      return { success: false, message: "Invalid hostelId" };
    }

    try {
      setLoading(true);

      const params = {
        startDate: filters?.startDate,
        endDate: filters?.endDate,
        period: filters?.period,
        categoryId: filters?.category,
        subCategoryId: filters?.subCategory,
        paymentMode: filters?.paymentMode,
        createdBy: filters?.createdBy,
        paidTo: filters?.paidTo,
        page: filters?.page ?? 1,
        size: filters?.size ?? 10,
      };

      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([_, value]) =>
            value !== undefined &&
            value !== null &&
            value !== ""
        )
      );

      const token = await retriveData("token");
      const axios = getAxios();

      const res = await axios.get(
        `/v2/reports/download/expense/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: cleanParams,
          paramsSerializer: (params) =>
            qs.stringify(params, {
              arrayFormat: "repeat",
            }),
        }
      );

      if (res.status === 200) {
        return {
          success: true,
          url: res.data,
        };
      }

      return { success: false, message: "Download failed" };

    } catch (err) {
      return {
        success: false,
        message: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  }

  const downloadInvoiceReport = async (hostelId, filters) => {
    if (!hostelId) {
      return { success: false, message: "Invalid hostelId" };
    }

    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const params = {
        search: filters.search || undefined,
        paymentStatus: filters.paymentStatus?.length
          ? filters.paymentStatus
          : undefined,

        invoiceModes: filters.invoiceModes?.length
          ? filters.invoiceModes
          : undefined,

        invoiceTypes: filters.invoiceTypes?.length
          ? filters.invoiceTypes
          : undefined,

        createdBy: filters.createdBy?.length
          ? filters.createdBy
          : undefined,

        period: filters.period || undefined,

        minPaidAmount: filters.minPaidAmount || undefined,
        maxPaidAmount: filters.maxPaidAmount || undefined,

        minOutstandingAmount:
          filters.minOutstandingAmount || undefined,

        maxOutstandingAmount:
          filters.maxOutstandingAmount || undefined,

        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,

        page: filters.page ?? 1,
        size: filters.size ?? 10,
      };

      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([_, value]) =>
            value !== undefined &&
            value !== null &&
            value !== ""
        )
      );

      const res = await axios.get(
        `/v2/reports/download/invoice/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: cleanParams,
          paramsSerializer: (params) =>
            qs.stringify(params, { arrayFormat: "repeat" }),
        }
      );

      if (res?.status === 200) {
        return {
          success: true,
          url: res.data,
        };
      }

      return { success: false, message: "Download failed" };

    } catch (err) {
      return {
        success: false,
        message: err.response?.data || err?.message,
      };
    } finally {
      setLoading(false);
    }
  };

  const getHostelPlans = async () => {
    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const res = await axios.get(
        `/v2/plans`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("PLANS RESPONSE →", res.data);

      return {
        success: true,
        data: res.data,
      };

    } catch (err) {
      console.log("PLANS ERROR →", err.response?.data || err.message);

      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };

  const getCurrentHostelPlan = async (hostelId) => {
    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const res = await axios.get(
        `/v2/plans/${hostelId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("CURRENT PLAN →", res.data);
      setCurrentPlan(res.data);
      return {
        success: true,
        data: res.data,

      };

    } catch (err) {
      console.log("CURRENT PLAN ERROR →", err.response?.data || err.message);

      return {
        success: false,
        data: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };

  const postSubscription = async (hostelId, payload) => {
    console.log(hostelId)

    try {
      const token = await retriveData("token");
      console.log(token)
      const axios = await getAxios();

      const response = await axios.post(`/v2/subscription/mobile/subscribe/${hostelId}`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      return response;
    } catch (error) {
      return { status: error.response.status, message: error.response.data }
    }

  }

  const verfiyPayment = async (hostelId, paymentId) => {
    try {
      const token = await retriveData("token");
      console.log(token)
      const axios = await getAxios();

      const response = await axios.get(`/v2/subscription/payment/verify/${hostelId}/${paymentId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        }
      })
      console.log(response)
      return response;
    } catch (error) {
      return { status: error.response.status, message: error.response.data }
    }
  }

  const downloadSubscriptionBill = async (hostelId, subscriptionId) => {
    if (!hostelId || !subscriptionId) {
      return { success: false, message: "Invalid hostelId or subscriptionId" };
    }

    try {
      setLoading(true);

      const token = await retriveData("token");
      const axios = getAxios();

      const res = await axios.get(
        `/v2/subscription/download/${hostelId}/${subscriptionId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res?.status === 200) {
        return {
          success: true,
          url: res.data,
        };
      }

      return { success: false, message: "Download failed" };

    } catch (err) {
      return {
        success: false,
        message: err.response?.data || err.message,
      };
    } finally {
      setLoading(false);
    }
  };

  //   try {
  //     setLoading(true);

  //     const token = await retriveData("token");
  //     const axios = getAxios();

  //     const params = {
  //       startDate: filters?.startDate,
  //       endDate: filters?.endDate,
  //       period: filters?.period,
  //       status: filters?.status,
  //       floor: filters?.floor,
  //       room: filters?.room,
  //       search: filters?.search,
  //       sharingType: filters?.sharingType,
  //       page: filters?.page ?? 1,
  //       size: filters?.size ?? 10,
  //     };

  //     const cleanParams = Object.fromEntries(
  //       Object.entries(params).filter(
  //         ([_, value]) =>
  //           value !== undefined &&
  //           value !== null &&
  //           value !== ""
  //       )
  //     );

  //     const res = await axios.get(
  //       `/v2/reports/tenants/${hostelId}`,
  //       {
  //         headers: {
  //           Authorization: `Bearer ${token}`,
  //         },
  //         params: cleanParams,
  //         paramsSerializer: (params) =>
  //           qs.stringify(params, {
  //             arrayFormat: "repeat",
  //           }),
  //       }
  //     );

  //     return {
  //       success: true,
  //       data: res.data,
  //     };
  //   } catch (err) {
  //     return {
  //       success: false,
  //       data: err.response?.data || err.message,
  //     };
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  const getTenantReportDownload = async (hostelId, filters = {}) => {
    try {
      const token = await retriveData("token");
      const axios = getAxios();

      const params = {
        search: filters?.search,

        status: Array.isArray(filters?.status)
          ? filters.status
          : filters?.status,

        room: Array.isArray(filters?.room)
          ? filters.room
          : filters?.room,

        floor: Array.isArray(filters?.floor)
          ? filters.floor
          : filters?.floor,

        period: filters?.period,

        startDate: filters?.startDate,
        endDate: filters?.endDate,

        sharingType: Array.isArray(filters?.sharingType)
          ? filters.sharingType
          : filters?.sharingType,
      };

      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([_, value]) => {
          if (
            value === undefined ||
            value === null ||
            value === ""
          ) {
            return false;
          }

          if (Array.isArray(value) && value.length === 0) {
            return false;
          }

          return true;
        })
      );

      console.log("========== PDF API PARAMS ==========");
      console.log("cleanParams:", cleanParams);

      const queryString = qs.stringify(cleanParams, {
        arrayFormat: "repeat",
      });

      console.log("PDF QUERY STRING:", queryString);

      const res = await axios.get(
        `/v2/reports/download/${hostelId}?${queryString}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("TENANT REPORT DOWNLOAD RESPONSE →", res.data);

      return {
        success: true,
        data: res.data,
      };

    } catch (error) {
      console.log(
        "TENANT REPORT DOWNLOAD ERROR →",
        error.response?.data || error.message
      );

      return {
        success: false,
        data: error.response?.data || error.message,
      };
    }
  };

  // Consolidated invoice PDF (Export Collection Sheet) → returns the PDF link
  const downloadConsolidatedInvoice = async (hostelId, filters = {}) => {
    if (!hostelId) {
      return { success: false, message: "Invalid hostelId" };
    }
    try {
      const axios = getAxios();

      const body = {
        search: filters.search || undefined,
        paymentStatus: filters.paymentStatus?.length ? filters.paymentStatus : undefined,
        invoiceModes: filters.invoiceModes?.length ? filters.invoiceModes : undefined,
        invoiceTypes: filters.invoiceTypes?.length ? filters.invoiceTypes : undefined,
        createdBy: filters.createdBy?.length ? filters.createdBy : undefined,
        period: filters.period || undefined,
        minPaidAmount: filters.minPaidAmount ?? undefined,
        maxPaidAmount: filters.maxPaidAmount ?? undefined,
        minOutstandingAmount: filters.minOutstandingAmount ?? undefined,
        maxOutstandingAmount: filters.maxOutstandingAmount ?? undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        floorIds: filters.floorIds?.length ? filters.floorIds : undefined,
        includePaidInvoice: filters.includePaidInvoice,
        includeEmptyBeds: filters.includeEmptyBeds,
        groupBy: filters.groupBy || undefined,
        includeSubTotals: filters.includeSubTotals,
        includeGrandTotal: filters.includeGrandTotal,
        includeHostelName: filters.includeHostelName,
        isPaginated: filters.isPaginated ?? false,
        page: filters.page,
        size: filters.size,
        tableColumns: filters.tableColumns?.length ? filters.tableColumns : undefined,
      };

      const cleanBody = Object.fromEntries(
        Object.entries(body).filter(([_, v]) => v !== undefined && v !== null && v !== "")
      );

      const res = await axios.post(
        `/v2/reports/download/invoice/consolidated/${hostelId}`,
        cleanBody
      );

      console.log("CONSOLIDATED PDF REQUEST →", JSON.stringify(cleanBody));
      console.log("CONSOLIDATED PDF RESPONSE →", res?.status, JSON.stringify(res?.data));

      if (res?.status === 200) {
        const d = res.data;
        // link may come as a plain string or inside an object
        const url = typeof d === "string"
          ? d
          : d?.url ?? d?.fileUrl ?? d?.pdfUrl ?? d?.link ?? d?.downloadUrl
            ?? (typeof d?.data === "string" ? d.data : d?.data?.url);
        return url ? { success: true, url } : { success: false, message: "PDF link missing" };
      }
      return { success: false, message: "Download failed" };
    } catch (err) {
      console.log("CONSOLIDATED PDF ERROR →", err.response?.data || err?.message);
      return { success: false, message: err.response?.data?.message || err?.message || "Download failed" };
    }
  };

  // options.store === false → just return the data (used by the export preview so the
  // Invoice Register list keeps showing its own filtered data).
  const consolidatedInvoiceList=async(hostelId,filters,options={})=>{
console.log("filterssect",filters)
    const axios= getAxios();
     const token = await retriveData("token");

    const payload={
      floorIds: filters?.floorIds,
      paymentStatus: filters?.paymentStatus,
      // From the consolidated "Filter by" sheet — undefined values are dropped from the JSON body.
      search: filters?.search,
      startDate: filters?.startDate, // DD-MM-YYYY
      endDate: filters?.endDate,
      period: filters?.period,
      includePaidInvoice: filters?.includeFullyPaid,
      includeEmptyBeds: filters?.includeFullyPaid,
    }

    try{
      const res= await axios.post(`/v2/reports/invoice/consolidated/${hostelId}`, payload
        // {
        //   headers: {
        //     Authorization: `Bearer ${token}`,
        //   },
        //   params: params
        // }
       )
      console.log("kirpa",res)
      if(res.status ===200 && options?.store !== false){
        setConsolidatedInvoice(res?.data)
      }
        return {
        success: true,
        data: res.data,
      };
    }catch(error){
       console.log(
        "TENANT REPORT DOWNLOAD ERROR →",
        error.response?.data || error.message
      );

      return {
        success: false,
        data: error.response?.data || error.message,
      };
    }
  }

  return (
    <ElectricityContext.Provider value={{
      getElectricity, updateElectricity, changeRoomHostelElectricity, getBillingConfig, addBillingRecurring, getRoleByHostel,
      getRoleModules, addRole, updateRole, deleteRole, loading, setLoading, getUsersByHostel, addUser, updateUser, deleteUser, getReportsByHostel, Reportsdetails, GetInvoiceReports, invoiceReports, getTenantRegisterReport, GetExpenseRegisterReport, getReceiptRegisterReport, downloadReceiptReport,
      downloadExpenseReport, downloadInvoiceReport, getHostelPlans, getCurrentHostelPlan, NewupdateElectricityRule, postSubscription, verfiyPayment, currentPlan, downloadSubscriptionBill, billingRuleData,
      getTenantReportDownload,consolidatedInvoiceList,consolidateInvoice,downloadConsolidatedInvoice
    }}>
      {children}
    </ElectricityContext.Provider>
  );
};
