import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { investmentAPI, notificationAPI, startupAPI } from "../api/services";
import { useAuth } from "../context/AuthContext";
import "./Dashboard.css";

export default function Dashboard() {
  const { user, getRole } = useAuth();
  const role = getRole();

  const [startups, setStartups] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [startupRes, notificationRes] = await Promise.all([
          startupAPI.getAll(),
          notificationAPI.myNotifications(),
        ]);

        setStartups(startupRes.data?.data || []);
        setNotifications(notificationRes.data?.data || []);

        if (role === "INVESTOR") {
          const investmentRes = await investmentAPI.myInvestments();
          setInvestments(investmentRes.data?.data || []);
        } else {
          setInvestments([]);
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [role]);

  const totals = useMemo(() => {
    const totalFunding = startups.reduce(
      (sum, startup) => sum + (startup.fundingGoal || 0),
      0,
    );
    const totalInvested = investments.reduce(
      (sum, inv) => sum + (inv.amount || 0),
      0,
    );
    return { totalFunding, totalInvested };
  }, [startups, investments]);

  if (loading)
    return (
      <div className='loading-center'>
        <div className='spinner' />
      </div>
    );

  return (
    <div>
      <div className='page-header'>
        <h1>Welcome back, {user?.name || user?.email}</h1>
        <p>Here is what is happening on FounderLink</p>
      </div>

      <div className='stats-grid'>
        <div className='stat-card card'>
          <div className='stat-icon stat-icon-startups'>S</div>
          <div className='stat-value'>{startups.length}</div>
          <div className='stat-label'>Total Startups</div>
        </div>
        {role === "INVESTOR" && (
          <div className='stat-card card'>
            <div className='stat-icon stat-icon-invest'>I</div>
            <div className='stat-value'>{investments.length}</div>
            <div className='stat-label'>My Investments</div>
          </div>
        )}
        {role === "INVESTOR" && (
          <div className='stat-card card'>
            <div className='stat-icon stat-icon-money'>₹</div>
            <div className='stat-value'>
              ₹{totals.totalInvested.toLocaleString('en-IN')}
            </div>
            <div className='stat-label'>Total Invested</div>
          </div>
        )}
        <div className='stat-card card'>
          <div className='stat-icon stat-icon-bell'>N</div>
          <div className='stat-value'>{notifications.length}</div>
          <div className='stat-label'>Notifications</div>
        </div>
        <div className='stat-card card'>
          <div className='stat-icon stat-icon-goal'>G</div>
          <div className='stat-value'>
            ₹{totals.totalFunding.toLocaleString('en-IN')}
          </div>
          <div className='stat-label'>Total Funding Goals</div>
        </div>
      </div>

      <div className='dashboard-sections'>
        <div className='section'>
          <div className='section-header'>
            <h2>Recent Startups</h2>
            <Link
              to='/startups'
              className='btn btn-outline'
            >
              View All
            </Link>
          </div>
          {startups.length === 0 ? (
            <div className='empty-state'>
              <div className='icon'>S</div>
              <p>No startups yet</p>
            </div>
          ) : (
            <div className='grid-2'>
              {startups.slice(0, 4).map((startup) => (
                <div
                  key={startup.id}
                  className='startup-mini card'
                >
                  <div className='startup-mini-header'>
                    <span className='startup-name'>{startup.name}</span>
                    <span className='badge badge-primary startup-domain-badge'>
                      {startup.domain}
                    </span>
                  </div>
                  <p className='startup-desc'>
                    {startup.description?.slice(0, 80)}{startup.description && startup.description.length > 80 ? '...' : ''}
                  </p>
                  <div className='startup-funding'>
                    Goal:{" "}
                    <strong>₹{startup.fundingGoal?.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className='section'>
          <div className='section-header'>
            <h2>Recent Notifications</h2>
            <Link
              to='/notifications'
              className='btn btn-outline'
            >
              View All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <div className='empty-state'>
              <div className='icon'>N</div>
              <p>No notifications</p>
            </div>
          ) : (
            <div className='notif-list'>
              {notifications.slice(0, 5).map((notification) => (
                <div
                  key={notification.id}
                  className='notif-item card'
                >
                  <span
                    className={`badge badge-${notification.type === "INVESTMENT" ? "success" : notification.type === "TEAM" ? "primary" : "warning"}`}
                  >
                    {notification.type}
                  </span>
                  <p>{notification.message}</p>
                  <small>
                    {notification.createdAt
                      ? new Date(notification.createdAt).toLocaleString()
                      : ""}
                  </small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
